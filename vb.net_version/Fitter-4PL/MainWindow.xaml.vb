' File: MainWindow.xaml.vb
Imports Microsoft.Win32
Imports OxyPlot
Imports OxyPlot.Axes
Imports OxyPlot.Series
Imports OxyPlot.Wpf

Public Class MainWindow

    Private VM As New MainViewModel()

    Public Sub New()
        InitializeComponent()
        DataContext = VM
    End Sub

    Private Sub OnLoadData(sender As Object, e As RoutedEventArgs)

        Dim ofd As New OpenFileDialog With {
        .Filter = "Excel (*.xlsx)|*.xlsx",
        .Multiselect = True
    }

        If ofd.ShowDialog() <> True Then Return

        For Each file In ofd.FileNames

            Dim plate = ExcelPlateLoader.LoadPlate(file)
            Dim vmPlate As New PlateViewModel(plate)

            VM.Plates.Add(vmPlate)
            VM.SelectedPlate = vmPlate

        Next

    End Sub

    ' ============================================================
    '  LaTeX 构造函数
    ' ============================================================
    Private Function BuildLatexEquation(
        A As Double,
        B As Double,
        C As Double,
        D As Double
    ) As String

        Return String.Concat(
        "y(x) = ", D.ToString("F4"), " + ",
        "\frac{", A.ToString("F4"), " - ", D.ToString("F4"),
        "}{1 + \left(\frac{x}{", C.ToString("F4"),
        "}\right)^{", B.ToString("F4"), "}}"
    )

    End Function
    Private Sub OnFit(sender As Object, e As RoutedEventArgs)

        If VM.SelectedPlate Is Nothing Then Return

        VM.SelectedPlate.FitAll()

    End Sub

    ' ===== 坐标轴切换 =====
    Private Sub OnAxisChanged(sender As Object, e As RoutedEventArgs)
        Dim cb = TryCast(sender, CheckBox)
        If cb Is Nothing Then Return

        VM.UseLogX = cb.IsChecked.GetValueOrDefault(True)
        VM.RefreshPlot()
    End Sub

    Private Sub OnXScaleChanged(sender As Object, e As RoutedPropertyChangedEventArgs(Of Double))
        VM.SetXScale(e.NewValue)
    End Sub

    Private Sub OnYScaleChanged(sender As Object, e As RoutedPropertyChangedEventArgs(Of Double))
        VM.SetYScale(e.NewValue)
    End Sub

    Private Sub OnAxisModeChanged(sender As Object, e As RoutedEventArgs)

        ' X Log
        Dim xLog = TryCast(sender, CheckBox)
        If xLog IsNot Nothing AndAlso xLog.Content.ToString().Contains("X") Then
            VM.UseLogX = xLog.IsChecked.GetValueOrDefault(True)
        End If

        ' Y Log
        If xLog IsNot Nothing AndAlso xLog.Content.ToString().Contains("Y") Then
            VM.UseLogY = xLog.IsChecked.GetValueOrDefault(False)
        End If

        VM.RebuildAxes()
    End Sub

    Private Sub PlotView_MouseMove(sender As Object, e As MouseEventArgs)

        Dim pv = DirectCast(sender, OxyPlot.Wpf.PlotView)
        Dim vm = DirectCast(DataContext, MainViewModel)
        Dim model = pv.ActualModel
        If model Is Nothing Then Return

        Dim pos = e.GetPosition(pv)
        Dim mousePt As New OxyPlot.ScreenPoint(pos.X, pos.Y)

        Dim bestHit As OxyPlot.TrackerHitResult = Nothing
        Dim bestDist As Double = Double.MaxValue

        For Each s In model.Series
            If TypeOf s Is ScatterSeries Then

                Dim hit = s.GetNearestPoint(mousePt, False)
                If hit Is Nothing Then Continue For

                Dim dx = hit.Position.X - mousePt.X
                Dim dy = hit.Position.Y - mousePt.Y
                Dim dist = Math.Sqrt(dx * dx + dy * dy)

                If dist < bestDist AndAlso dist < 15 Then
                    bestDist = dist
                    bestHit = hit
                End If
            End If
        Next

        ' ❌ 没命中 → 移除所有辅助元素
        If bestHit Is Nothing Then
            model.Annotations.Remove(vm.XTrackerLine)
            model.Annotations.Remove(vm.YTrackerLine)
            model.Annotations.Remove(vm.CoordLabel)
            model.InvalidatePlot(False)
            Return
        End If

        ' ✅ 命中
        Dim dp = bestHit.DataPoint

        ' 十字线
        vm.XTrackerLine.X = dp.X
        vm.YTrackerLine.Y = dp.Y

        ' 坐标文本内容
        vm.CoordLabel.Text =
        $"X = {dp.X:0.###}" & vbCrLf &
        $"Y = {dp.Y:0.###}"

        ' 文本显示在点的右上角（数据坐标）
        ' ✅ 1. 明确使用“左下角作为锚点”
        vm.CoordLabel.TextHorizontalAlignment = HorizontalAlignment.Left
        vm.CoordLabel.TextVerticalAlignment = VerticalAlignment.Bottom

        ' ✅ 2. 数据点 → 屏幕点
        Dim xAxis = model.Axes.First(Function(a) a.Position = AxisPosition.Bottom)
        Dim yAxis = model.Axes.First(Function(a) a.Position = AxisPosition.Left)

        Dim screenPt = xAxis.Transform(dp.X, dp.Y, yAxis)

        ' ✅ 3. 屏幕坐标右上角偏移（像素级，精准）
        Dim offsetX As Double = 40  ' 向右
        Dim offsetY As Double = -50  ' 向上

        Dim shiftedScreenPt As New ScreenPoint(
            screenPt.X + offsetX,
            screenPt.Y + offsetY
        )

        ' ✅ 4. 屏幕 → 数据坐标
        vm.CoordLabel.TextPosition = xAxis.InverseTransform(shiftedScreenPt.X, shiftedScreenPt.Y, yAxis)

        ' 添加（如果还没加）
        If Not model.Annotations.Contains(vm.XTrackerLine) Then
            model.Annotations.Add(vm.XTrackerLine)
            model.Annotations.Add(vm.YTrackerLine)
            model.Annotations.Add(vm.CoordLabel)
        End If

        model.InvalidatePlot(False)

    End Sub

    Private Sub OnExport(sender As Object, e As RoutedEventArgs)

        If VM.SelectedPlate Is Nothing Then Return

        Dim exporter As New OxyPlot.Wpf.PngExporter With {
            .Width = 1200,
            .Height = 800
        }

        exporter.ExportToFile(VM.SelectedPlate.PlotModel, "plot.png")

    End Sub


End Class