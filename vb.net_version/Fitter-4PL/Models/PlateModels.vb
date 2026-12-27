Public Class WellPoint
    Public Property X As Double
    Public Property Y As Double
End Class

Public Class SampleCurve
    Public Property Name As String
    Public Property Points As New List(Of WellPoint)
    Public Property FitParam As FourPLParam
End Class

Public Class PlateData
    Public Property Name As String
    Public Property Curves As New List(Of SampleCurve)
End Class