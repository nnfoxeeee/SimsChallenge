[Setup]
AppId=nnfoxeeee.SimChallenge
AppName=SimChallenge
AppVersion={#Version}
AppPublisher=nnfoxeeee
AppPublisherURL=https://github.com/nnfoxeeee/SimsChallenge
DefaultDirName={localappdata}\Programs\SimChallenge
PrivilegesRequired=lowest
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
UninstallDisplayIcon={app}\SimChallenge.exe
SetupIconFile=cup.ico
WizardStyle=modern
OutputDir=dist
OutputBaseFilename=SimChallenge-Setup
Compression=lzma2
SolidCompression=yes
DisableProgramGroupPage=yes
CloseApplications=yes
RestartApplications=no
[Languages]
Name: "ru"; MessagesFile: "compiler:Languages\Russian.isl"
[Tasks]
Name: desktopicon; Description: "Создать ярлык на рабочем столе"; Flags: unchecked
[Files]
Source: "SimChallenge\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs
[Icons]
Name: "{autoprograms}\SimChallenge — восстановление"; Filename: "{app}\SimChallenge.exe"; Parameters: "--recover"
Name: "{autoprograms}\SimChallenge"; Filename: "{app}\SimChallenge.exe"
Name: "{autodesktop}\SimChallenge"; Filename: "{app}\SimChallenge.exe"; Tasks: desktopicon
[Run]
Filename: "{app}\SimChallenge.exe"; Description: "Открыть SimChallenge"; Flags: postinstall nowait skipifsilent
Filename: "{app}\SimChallenge.exe"; Flags: nowait; Check: IsUpdate
[Code]
function IsUpdate: Boolean;
begin
 Result := WizardSilent and (ExpandConstant('{param:UPDATE|0}') = '1');
end;

