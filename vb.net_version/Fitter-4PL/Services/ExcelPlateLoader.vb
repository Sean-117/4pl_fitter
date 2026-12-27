Imports OfficeOpenXml
Imports System.IO

Public Class ExcelPlateLoader

    Public Shared Function LoadPlate(ppath As String) As PlateData

        ExcelPackage.License.SetNonCommercialPersonal("Fitter-4PL")

        Dim plate As New PlateData With {
            .Name = Path.GetFileNameWithoutExtension(ppath)
        }

        Using pkg As New ExcelPackage(New FileInfo(ppath))

            Dim sheets = pkg.Workbook.Worksheets

            ' ✅ 必须按顺序
            Dim layout = sheets(0)
            Dim conc = sheets(1)
            Dim od = sheets(2)

            ' ✅ 名称校验（只用于确认）
            If Not layout.Name.ToLower().Contains("layout") Then Throw New Exception("Sheet1必须为Layout")
            If Not conc.Name.ToLower().Contains("conc") Then Throw New Exception("Sheet2必须为Concentration")
            If Not od.Name.ToLower().Contains("od") Then Throw New Exception("Sheet3必须为OD")

            ' ✅ 判断模式（严格）
            Dim isCol = IsColumnMode(layout)
            Dim isRow = IsRowMode(layout)

            If isCol AndAlso Not isRow Then
                LoadByColumn(layout, conc, od, plate)

            ElseIf isRow AndAlso Not isCol Then
                LoadByRow(layout, conc, od, plate)

            Else
                Throw New Exception("Layout无法识别（必须标准行或列模式）")
            End If

        End Using

        Return plate

    End Function

    ' =========================
    ' ✅ 严格列模式
    ' 每列必须完全一致（A-H）
    ' =========================
    Private Shared Function IsColumnMode(ws As ExcelWorksheet) As Boolean

        For col = 2 To 13

            Dim baseVal = ws.Cells(2, col).Text

            For row = 3 To 9
                If ws.Cells(row, col).Text <> baseVal Then
                    Return False
                End If
            Next

        Next

        Return True

    End Function

    ' =========================
    ' ✅ 严格行模式
    ' 每行必须完全一致（1-12）
    ' =========================
    Private Shared Function IsRowMode(ws As ExcelWorksheet) As Boolean

        For row = 2 To 9

            Dim baseVal = ws.Cells(row, 2).Text

            For col = 3 To 13
                If ws.Cells(row, col).Text <> baseVal Then
                    Return False
                End If
            Next

        Next

        Return True

    End Function

    ' =========================
    ' ✅ 按列加载
    ' =========================
    Private Shared Sub LoadByColumn(layout As ExcelWorksheet, conc As ExcelWorksheet, od As ExcelWorksheet, plate As PlateData)

        For col = 2 To 13

            Dim sampleName = layout.Cells(2, col).Text

            Dim curve As New SampleCurve With {.Name = sampleName}

            For row = 2 To 9

                curve.Points.Add(New WellPoint With {
                    .X = Parse(conc.Cells(row, col).Text),
                    .Y = Parse(od.Cells(row, col).Text)
                })

            Next

            plate.Curves.Add(curve)

        Next

    End Sub

    ' =========================
    ' ✅ 按行加载
    ' =========================
    Private Shared Sub LoadByRow(layout As ExcelWorksheet, conc As ExcelWorksheet, od As ExcelWorksheet, plate As PlateData)

        For row = 2 To 9

            Dim sampleName = layout.Cells(row, 2).Text

            Dim curve As New SampleCurve With {.Name = sampleName}

            For col = 2 To 13

                curve.Points.Add(New WellPoint With {
                    .X = Parse(conc.Cells(row, col).Text),
                    .Y = Parse(od.Cells(row, col).Text)
                })

            Next

            plate.Curves.Add(curve)

        Next

    End Sub

    ' =========================
    Private Shared Function Parse(s As String) As Double
        Dim v As Double = 0
        Double.TryParse(s, v)
        Return v
    End Function

End Class