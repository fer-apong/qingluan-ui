' ============================================================
'  UI Design Standards - stop the local preview server
' ------------------------------------------------------------
'  Usage: double-click this file, or run
'         wscript general\serve-stop.vbs
'
'  Terminates only node processes whose command line contains
'  serve.cjs, so the CodeGraph daemon and other Node projects
'  are left alone.
'
'  Keep this file pure ASCII (VBScript parses .vbs as ANSI).
' ============================================================
Option Explicit

Dim wmi, procs, p, killed, cmdline, msg, isConsole

Set wmi = GetObject("winmgmts:\\.\root\cimv2")
Set procs = wmi.ExecQuery("SELECT * FROM Win32_Process WHERE Name='node.exe'")

killed = 0
For Each p In procs
  cmdline = ""
  On Error Resume Next
  cmdline = p.CommandLine
  On Error GoTo 0
  If Len(cmdline) > 0 Then
    If InStr(LCase(cmdline), "serve.cjs") > 0 Then
      p.Terminate
      killed = killed + 1
    End If
  End If
Next

If killed = 0 Then
  msg = "Preview server is not running."
Else
  msg = "Stopped " & killed & " preview server process(es)."
End If

' Double-click (wscript) gets a dialog; terminal use (cscript) gets a
' line of output instead of a blocking modal that hangs scripts.
isConsole = (LCase(Right(WScript.FullName, 11)) = "cscript.exe")
If isConsole Then
  WScript.Echo msg
Else
  MsgBox msg, vbInformation, "UI Standards"
End If
