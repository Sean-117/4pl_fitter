' file: Services/DataIO.vb
Imports System.IO
Imports System.Text

Public Class DataIO

    Public Shared Sub LoadCsv(path As String, x As List(Of Double), y As List(Of Double))
        x.Clear()
        y.Clear()

        ' ✅ 关键：FileShare.ReadWrite
        Using fs As New FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite)
            Using sr As New StreamReader(fs, Encoding.UTF8)

                ' 跳过表头
                sr.ReadLine()

                While Not sr.EndOfStream
                    Dim line = sr.ReadLine()
                    If String.IsNullOrWhiteSpace(line) Then Continue While

                    Dim p = line.Split(","c)
                    If p.Length < 2 Then Continue While

                    x.Add(Double.Parse(p(0)))
                    y.Add(Double.Parse(p(1)))
                End While

            End Using
        End Using
    End Sub

End Class