' file: ViewModels/ MainViewModel.vb
Imports System.ComponentModel
Imports OxyPlot
Imports OxyPlot.Axes
Imports OxyPlot.Series
Imports OxyPlot.Annotations

Imports System.Collections.ObjectModel

Public Class MainViewModel
    Implements INotifyPropertyChanged

    ' ================== Plate ==================
    Public Property Plates As New ObservableCollection(Of PlateViewModel)
    Public Property SelectedPlate As PlateViewModel

    ' ================== Plot ==================
    Public Property PlotModel As PlotModel
    Public Property PlotController As PlotController

    ' ================== Tracker / Label（MainWindow 直接访问） ==================
    Public ReadOnly Property XTrackerLine As LineAnnotation
    Public ReadOnly Property YTrackerLine As LineAnnotation
    Public ReadOnly Property CoordLabel As TextAnnotation

    ' ================== 拟合选项 ==================
    Public Property FixA As Boolean = False
    Public Property FixD As Boolean = False

    ' ================== 拟合参数 ==================
    Private _A As Double
    Public Property A As Double
        Get
            Return _A
        End Get
        Set(value As Double)
            _A = value
            OnPropertyChanged(NameOf(A))
        End Set
    End Property

    Private _B As Double
    Public Property B As Double
        Get
            Return _B
        End Get
        Set(value As Double)
            _B = value
            OnPropertyChanged(NameOf(B))
        End Set
    End Property

    Private _C As Double
    Public Property C As Double
        Get
            Return _C
        End Get
        Set(value As Double)
            _C = value
            OnPropertyChanged(NameOf(C))
        End Set
    End Property

    Private _D As Double
    Public Property D As Double
        Get
            Return _D
        End Get
        Set(value As Double)
            _D = value
            OnPropertyChanged(NameOf(D))
        End Set
    End Property

    ' ================== 状态 ==================
    Private _Status As String
    Public Property Status As String
        Get
            Return _Status
        End Get
        Set(value As String)
            _Status = value
            OnPropertyChanged(NameOf(Status))
        End Set
    End Property

    ' ================== 统计指标 ==================
    Private _R2 As Double
    Public Property R2 As Double
        Get
            Return _R2
        End Get
        Set(value As Double)
            _R2 = value
            OnPropertyChanged(NameOf(R2))
        End Set
    End Property

    Private _CI_Low As Double()
    Public Property CI_Low As Double()
        Get
            Return _CI_Low
        End Get
        Set(value As Double())
            _CI_Low = value
            OnPropertyChanged(NameOf(CI_Low))
        End Set
    End Property

    Private _CI_High As Double()
    Public Property CI_High As Double()
        Get
            Return _CI_High
        End Get
        Set(value As Double())
            _CI_High = value
            OnPropertyChanged(NameOf(CI_High))
        End Set
    End Property

    Private _AdjustedR2 As Double
    Public Property AdjustedR2 As Double
        Get
            Return _AdjustedR2
        End Get
        Set(value As Double)
            _AdjustedR2 = value
            OnPropertyChanged(NameOf(AdjustedR2))
        End Set
    End Property

    Private _AIC As Double
    Public Property AIC As Double
        Get
            Return _AIC
        End Get
        Set(value As Double)
            _AIC = value
            OnPropertyChanged(NameOf(AIC))
        End Set
    End Property

    Private _RMSE As Double
    Public Property RMSE As Double
        Get
            Return _RMSE
        End Get
        Set(value As Double)
            _RMSE = value
            OnPropertyChanged(NameOf(RMSE))
        End Set
    End Property

    ' ================== 坐标轴 / 缩放 ==================
    Public Property UseLogX As Boolean = True
    Public Property UseLogY As Boolean = False

    Private XScale As Double = 1.0
    Private YScale As Double = 1.0

    ' ================== 数据 ==================
    Public ReadOnly Property X As New List(Of Double)
    Public ReadOnly Property Y As New List(Of Double)

    ' ================== 构造 ==================
    Public Sub New()

        PlotModel = New PlotModel With {.Title = "4PL Logistic Curve"}

        PlotController = New PlotController()
        PlotController.UnbindAll()
        PlotController.BindMouseDown(OxyMouseButton.Left, PlotCommands.PanAt)
        PlotController.BindMouseDown(OxyMouseButton.Right, PlotCommands.ZoomRectangle)
        PlotController.BindMouseWheel(PlotCommands.ZoomWheel)

        ' ----- Tracker -----
        XTrackerLine = New LineAnnotation With {
            .Type = LineAnnotationType.Vertical,
            .Color = OxyColors.Gray,
            .LineStyle = LineStyle.Dash,
            .Layer = AnnotationLayer.AboveSeries
        }

        YTrackerLine = New LineAnnotation With {
            .Type = LineAnnotationType.Horizontal,
            .Color = OxyColors.Gray,
            .LineStyle = LineStyle.Dash,
            .Layer = AnnotationLayer.AboveSeries
        }

        CoordLabel = New TextAnnotation With {
            .Text = "",
            .Background = OxyColor.FromAColor(200, OxyColors.White),
            .Stroke = OxyColors.Gray,
            .Layer = AnnotationLayer.AboveSeries
        }

        BuildAxes()
    End Sub

    ' ================== 坐标轴 ==================
    Public Sub BuildAxes()

        PlotModel.Axes.Clear()

        PlotModel.Axes.Add(
            If(UseLogX,
               New LogarithmicAxis With {.Position = AxisPosition.Bottom, .Title = "Concentration"},
               New LinearAxis With {.Position = AxisPosition.Bottom, .Title = "Concentration"})
        )

        PlotModel.Axes.Add(
            If(UseLogY,
               New LogarithmicAxis With {.Position = AxisPosition.Left, .Title = "Response"},
               New LinearAxis With {.Position = AxisPosition.Left, .Title = "Response"})
        )
    End Sub

    Public Sub RebuildAxes()
        BuildAxes()
        ApplyAxisScale()
        PlotModel.InvalidatePlot(False)
    End Sub

    ' ================== 缩放 ==================
    Public Sub SetXScale(scale As Double)
        XScale = Math.Max(0.05, scale)
        ApplyAxisScale()
    End Sub

    Public Sub SetYScale(scale As Double)
        YScale = Math.Max(0.05, scale)
        ApplyAxisScale()
    End Sub

    Private Sub ApplyAxisScale()

        If PlotModel.Axes.Count < 2 Then Return

        Dim xAxis = PlotModel.Axes.First(Function(a) a.Position = AxisPosition.Bottom)
        Dim yAxis = PlotModel.Axes.First(Function(a) a.Position = AxisPosition.Left)

        If X.Any() Then
            Dim xmin = X.Where(Function(v) v > 0 OrElse Not UseLogX).Min()
            Dim xmax = X.Max()
            Dim cx = (xmin + xmax) / 2
            Dim rx = (xmax - xmin) / 2 / XScale
            xAxis.Zoom(cx - rx, cx + rx)
        End If

        If Y.Any() Then
            Dim ymin = Y.Min()
            Dim ymax = Y.Max()
            Dim cy = (ymin + ymax) / 2
            Dim ry = (ymax - ymin) / 2 / YScale
            yAxis.Zoom(cy - ry, cy + ry)
        End If
    End Sub

    ' ================== 绘图 ==================
    Public Sub RefreshPlot()

        PlotModel.Series.Clear()

        Dim scatter As New ScatterSeries With {
            .MarkerType = MarkerType.Circle,
            .MarkerSize = 4
        }

        For i = 0 To X.Count - 1
            scatter.Points.Add(New ScatterPoint(X(i), Y(i)))
        Next

        PlotModel.Series.Add(scatter)
        PlotModel.InvalidatePlot(True)
    End Sub

    ' ================== 自动初值 ==================
    Public Shared Function EstimateInitial4PL(
        x As List(Of Double),
        y As List(Of Double)
    ) As FourPLParam

        Dim pairs = x.Zip(y, Function(xi, yi) New With {.x = xi, .y = yi}).
                  OrderBy(Function(p) p.x).ToList()

        Dim A = pairs.Min(Function(p) p.y)
        Dim D = pairs.Max(Function(p) p.y)
        Dim mid = (A + D) / 2

        ' —— EC50 插值 ——
        Dim C As Double = pairs(pairs.Count \ 2).x
        For i = 0 To pairs.Count - 2
            If (pairs(i).y - mid) * (pairs(i + 1).y - mid) <= 0 Then
                Dim t = (mid - pairs(i).y) / (pairs(i + 1).y - pairs(i).y)
                C = pairs(i).x + t * (pairs(i + 1).x - pairs(i).x)
                Exit For
            End If
        Next

        ' —— Hill slope ——
        Dim B As Double = If(D > A, 1.0, -1.0)

        Return New FourPLParam With {
        .A = A,
        .B = B,
        .C = Math.Max(C, 0.000000001),
        .D = D
    }
    End Function

    ' ================== 拟合 ==================
    Public Sub Fit()

        If X.Count < 4 Then
            Status = "数据点不足，无法进行 4PL 拟合"
            Return
        End If

        Dim init As New FourPLParam(X, Y, FixA, FixD)

        Dim p = LevenbergMarquardt4PL.Fit(
            X.ToArray(), Y.ToArray(),
            init,
            R2, CI_Low, CI_High,
            AdjustedR2, AIC, RMSE,
            FixA, FixD
        )

        ' ================== 参数 ==================
        Me.A = p.A
        Me.B = p.B
        Me.C = p.C
        Me.D = p.D

        ' ================== 统计指标 ==================
        'Me.R2 = R2          ' 使用属性设置器（触发通知）
        'Me.AdjustedR2 = AdjustedR2
        'Me.AIC = aicVal
        'Me.RMSE = rmseVal

        RefreshPlot()

        Dim curve As New LineSeries With {.Color = OxyColors.Red, .StrokeThickness = 2}

        Dim xmin = X.Where(Function(v) v > 0 OrElse Not UseLogX).Min()
        Dim xmax = X.Max()

        For i = 0 To 300
            Dim t = i / 300.0
            Dim xi =
                If(UseLogX,
                   xmin * Math.Pow(xmax / xmin, t),
                   xmin + t * (xmax - xmin))
            curve.Points.Add(New DataPoint(xi, FourPLModel.Eval(xi, p)))
        Next

        PlotModel.Series.Add(curve)
        PlotModel.ResetAllAxes()
        PlotModel.InvalidatePlot(True)

        Status = "拟合完成"
    End Sub

    ' ================== 通知 ==================
    Public Event PropertyChanged As PropertyChangedEventHandler _
        Implements INotifyPropertyChanged.PropertyChanged

    Private Sub OnPropertyChanged(name As String)
        RaiseEvent PropertyChanged(Me, New PropertyChangedEventArgs(name))
    End Sub

End Class