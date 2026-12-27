Imports OxyPlot
Imports OxyPlot.Series
Imports OxyPlot.Axes

Public Class PlateViewModel

    Public Property IsPinned As Boolean = False
    Public Property IsFavorite As Boolean = False

    Public Property Data As PlateData
    Public Property PlotModel As PlotModel

    Public Sub New(p As PlateData)
        Data = p
        PlotModel = New PlotModel With {.Title = p.Name}
        BuildAxes()
    End Sub

    Private Sub BuildAxes()

        PlotModel.Axes.Clear()

        PlotModel.Axes.Add(New LogarithmicAxis With {
            .Position = AxisPosition.Bottom,
            .Title = "Concentration"
        })

        PlotModel.Axes.Add(New LinearAxis With {
            .Position = AxisPosition.Left,
            .Title = "OD"
        })

    End Sub

    Public Sub FitAll()

        For Each curve In Data.Curves

            Dim x = curve.Points.Select(Function(p) p.X).ToList()
            Dim y = curve.Points.Select(Function(p) p.Y).ToList()

            Dim init As New FourPLParam(x, y)

            Dim r2 As Double = 0
            Dim ciL() As Double = Nothing
            Dim ciH() As Double = Nothing
            Dim adj As Double = 0
            Dim aic As Double = 0
            Dim rmse As Double = 0

            curve.FitParam = LevenbergMarquardt4PL.Fit(
                x.ToArray(), y.ToArray(),
                init,
                r2, ciL, ciH,
                adj, aic, rmse
            )

        Next

        RefreshPlot()

    End Sub

    Public Sub RefreshPlot()

        PlotModel.Series.Clear()

        For Each curve In Data.Curves

            ' ===== scatter =====
            Dim scatter As New ScatterSeries With {
                .Title = curve.Name,
                .MarkerType = MarkerType.Circle,
                .MarkerSize = 3,
                .TrackerFormatString =
                    "{SeriesTitle}" & vbCrLf &
                    "X={2:0.###}" & vbCrLf &
                    "Y={4:0.###}"
            }

            For Each p In curve.Points
                scatter.Points.Add(New ScatterPoint(p.X, p.Y))
            Next

            PlotModel.Series.Add(scatter)

            ' ===== 拟合线 =====
            Dim fp = curve.FitParam
            If fp.C = 0 Then Continue For

            Dim line As New LineSeries With {
                .Title = curve.Name & " Fit",
                .StrokeThickness = 2
            }

            Dim xmin = curve.Points.Min(Function(p) p.X)
            Dim xmax = curve.Points.Max(Function(p) p.X)

            For i = 0 To 200

                Dim t = i / 200.0
                Dim x = xmin * Math.Pow(xmax / xmin, t)

                line.Points.Add(
                    New DataPoint(x, FourPLModel.Eval(x, fp))
                )

            Next

            PlotModel.Series.Add(line)

        Next

        PlotModel.IsLegendVisible = True
        PlotModel.InvalidatePlot(True)

    End Sub

End Class