#define MyAppName "Reed TTS"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Reed TTS"
#define MyAppExeName "Reed TTS.exe"
#define Build "dist\win-unpacked"

; Voices are NOT bundled: the app downloads them on first launch. Only the Piper engine must be in the build.
#if !FileExists(Build + "\resources\app\piper\piper.exe")
  #error "piper.exe is missing from the build. Run: npm run setup, then npm run build:dir, then compile this script."
#endif

[Setup]
AppId={{A2F43180-7DD1-4E73-9F2E-8B27565A763D}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\Programs\Reed TTS
DefaultGroupName={#MyAppName}
PrivilegesRequired=lowest
OutputDir=dist\installer
OutputBaseFilename=Reed-TTS-Setup
SetupIconFile=icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma2/max
SolidCompression=no
CloseApplications=yes
DisableProgramGroupPage=yes
WizardStyle=modern
ArchitecturesInstallIn64BitMode=x64

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "Create a desktop shortcut"; GroupDescription: "Additional icons:"; Flags: unchecked

[Files]
; The app and its code (no voices inside)
Source: "{#Build}\*"; DestDir: "{app}"; Excludes: "resources\app\voices\*"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\Reed TTS"; Filename: "{app}\{#MyAppExeName}"
Name: "{autodesktop}\Reed TTS"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "Launch Reed TTS"; Flags: postinstall nowait skipifsilent

[UninstallDelete]
Type: filesandordirs; Name: "{app}"

[Code]
// Downloaded voices live in {app}\resources\app\voices, so they are removed with the app.
// Settings live in %APPDATA%\reed-tts; ask before removing them.
procedure CurUninstallStepChanged(CurUninstallStep: TUninstallStep);
begin
  if (CurUninstallStep = usPostUninstall) and not UninstallSilent then
    if MsgBox('Also delete your Reed TTS settings?', mbConfirmation, MB_YESNO or MB_DEFBUTTON2) = IDYES then
      DelTree(ExpandConstant('{userappdata}\reed-tts'), True, True, True);
end;
