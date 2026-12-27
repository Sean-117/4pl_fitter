' file: Models/ FitResult4PL.vb
Public Class FitResult4PL
    Public Param As FourPLParam
    Public Covariance(,) As Double
    Public StdError() As Double
    Public CI95Low() As Double
    Public CI95High() As Double
End Class