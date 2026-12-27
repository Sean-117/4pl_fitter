' File: Models/FourPLModel.vb

Public Structure FourPLParam

    Public A As Double   ' Bottom
    Public B As Double   ' Hill slope
    Public C As Double   ' EC50
    Public D As Double   ' Top

    ' ===== 智能初值（与 LM: fixA / fixD 设计一致）=====
    Public Sub New(
        x As List(Of Double),
        y As List(Of Double),
        Optional fixA As Boolean = False,
        Optional fixD As Boolean = False
    )

        ' ================= 0. 处理 x = 0（Bottom 信息） =================
        Dim hasZero As Boolean = False
        Dim yZero As Double = 0.0

        For i = 0 To x.Count - 1
            If x(i) = 0 AndAlso y(i) > 0 Then
                hasZero = True
                yZero = y(i)
                Exit For
            End If
        Next

        ' ================= 1. 拟合用数据（x > 0） =================
        Dim data = x.
            Select(Function(xi, i) New With {.x = xi, .y = y(i)}).
            Where(Function(d) d.x > 0 AndAlso d.y > 0).
            OrderBy(Function(d) d.x).
            ToList()

        ' ================= 兜底处理 =================
        If data.Count < 4 Then
            A = If(hasZero, yZero, y.Min())
            D = y.Max()
            B = 1.0
            C = x.Where(Function(v) v > 0).DefaultIfEmpty(1.0).Average()
            Exit Sub
        End If

        Dim xs = data.Select(Function(d) d.x).ToArray()
        Dim ys = data.Select(Function(d) d.y).ToArray()

        ' ================= 2. Bottom / Top 初值 =================
        A = If(fixA AndAlso hasZero, yZero, ys.Min())
        D = If(fixD, ys.Max(), ys.Max())

        ' ================= 3. 判断曲线方向（B 符号） =================
        Dim n = ys.Length
        Dim lowMean = ys.Take(Math.Max(1, n \ 3)).Average()
        Dim highMean = ys.Skip(Math.Max(0, 2 * n \ 3)).Average()

        ' 高浓度响应更高 → 激活型 → B > 0
        B = If(highMean > lowMean, 1.0, -1.0)

        ' ================= 4. EC50 初值（优先半程点） =================
        Dim yMid = A + (D - A) / 2.0

        Dim bestIndex As Integer = 0
        Dim bestDiff As Double = Double.MaxValue
        For i = 0 To ys.Length - 1
            Dim diff = Math.Abs(ys(i) - yMid)
            If diff < bestDiff Then
                bestDiff = diff
                bestIndex = i
            End If
        Next

        C = xs(bestIndex)

        ' ================= 5. EC50 兜底（log-space / median） =================
        If Double.IsNaN(C) OrElse C <= 0 Then
            If IsLogSpaced(xs) Then
                Dim xmin = xs.Min()
                Dim xmax = xs.Max()
                C = Math.Exp((Math.Log(xmin) + Math.Log(xmax)) / 2.0)
            Else
                C = xs(xs.Length \ 2)
            End If
        End If

        ' ================= 6. 数值防护（匹配 LM 约束） =================
        C = Math.Max(C, 0.000001)
        If Math.Abs(B) < 0.1 Then B = Math.Sign(B) * 1.0

    End Sub

    ' ===== 判断是否等比稀释（log-space）=====
    Private Shared Function IsLogSpaced(x() As Double) As Boolean
        If x.Length < 3 Then Return False

        Dim ratios As New List(Of Double)
        For i = 1 To x.Length - 1
            If x(i - 1) > 0 Then
                ratios.Add(x(i) / x(i - 1))
            End If
        Next

        Dim rMean = ratios.Average()
        For Each r In ratios
            If Math.Abs(r - rMean) / rMean > 0.25 Then
                Return False
            End If
        Next

        Return True
    End Function

End Structure


Public Class FourPLModel

    ' ===== 模型函数 =====
    Public Shared Function Eval(x As Double, p As FourPLParam) As Double
        Return p.D + (p.A - p.D) / (1.0 + Math.Pow(x / p.C, p.B))
    End Function

End Class