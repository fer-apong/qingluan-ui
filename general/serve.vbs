' ============================================================
'  UI Design Standards - local preview server (no console window)
' ------------------------------------------------------------
'  Usage: double-click this file, or run  wscript general\serve.vbs
'
'  Why this exists: node.exe is a console program, so launching it
'  directly always opens a command prompt window, and closing that
'  window stops the server. This launcher uses WScript.Shell.Run
'  with window style 0 (SW_HIDE): node keeps running with no
'  window, and the launcher exits immediately, so closing the
'  preview page does not stop the server.
'
'  IMPORTANT: keep this file pure ASCII. VBScript parses .vbs as
'  ANSI, so UTF-8 Chinese text in comments breaks the parser at
'  an unpredictable line. Chinese notes live in README.md instead.
' ============================================================
Option Explicit

Dim fso, sh, here, target, url, nodeExe, cmd

Set fso = CreateObject("Scripting.FileSystemObject")
Set sh = CreateObject("WScript.Shell")

here = fso.GetParentFolderName(WScript.ScriptFullName)
target = fso.BuildPath(here, "serve.cjs")
url = "http://127.0.0.1:5189/"

If Not fso.FileExists(target) Then
  MsgBox "serve.cjs not found next to this script:" & vbCrLf & target, vbCritical, "UI Standards"
  WScript.Quit 1
End If

' If it is already running, just open the browser and stop here.
' The probe needs a timeout: plain MSXML2.XMLHTTP has none, so on a
' cold start it blocks and the launch statement below never runs
' (the symptom is "double-click does nothing").
If ServerIsUp(url) Then
  sh.Run url, 1, False
  WScript.Quit 0
End If

nodeExe = ResolveNode()
cmd = """" & nodeExe & """ """ & target & """"

' 0 = SW_HIDE (no window), False = do not wait for exit
sh.Run cmd, 0, False

' Give the process a moment, then open the browser as feedback
WScript.Sleep 800
sh.Run url, 1, False


' ---------- helpers ----------

Function ServerIsUp(u)
  Dim http
  ServerIsUp = False
  On Error Resume Next
  ' Only ServerXMLHTTP supports setTimeouts
  ' (milliseconds: resolve, connect, send, receive)
  Set http = CreateObject("MSXML2.ServerXMLHTTP.6.0")
  If Err.Number <> 0 Then
    Err.Clear
    Set http = CreateObject("MSXML2.ServerXMLHTTP")
    Err.Clear
  End If
  If Err.Number <> 0 Then
    Err.Clear
    On Error GoTo 0
    Exit Function
  End If

  http.setTimeouts 400, 400, 400, 800
  http.Open "GET", u, False
  http.Send
  If Err.Number = 0 Then ServerIsUp = True
  Err.Clear
  On Error GoTo 0
End Function

' Prefer the usual install locations, fall back to PATH
Function ResolveNode()
  Dim candidates, i
  candidates = Array( _
    sh.ExpandEnvironmentStrings("%ProgramFiles%\nodejs\node.exe"), _
    sh.ExpandEnvironmentStrings("%ProgramFiles(x86)%\nodejs\node.exe"), _
    sh.ExpandEnvironmentStrings("%LOCALAPPDATA%\Programs\nodejs\node.exe"), _
    sh.ExpandEnvironmentStrings("%APPDATA%\npm\node.exe"))
  For i = 0 To UBound(candidates)
    If fso.FileExists(candidates(i)) Then
      ResolveNode = candidates(i)
      Exit Function
    End If
  Next
  ResolveNode = "node"
End Function
