param([string]$From,[string]$To,[string]$Match,[string]$Kind='wav',[int]$Rate=32000,[int]$Kbps=48)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
[void][Windows.Media.Transcoding.MediaTranscoder,Windows.Media.Transcoding,ContentType=WindowsRuntime]
[void][Windows.Media.MediaProperties.MediaEncodingProfile,Windows.Media.MediaProperties,ContentType=WindowsRuntime]
$ex=[System.WindowsRuntimeSystemExtensions].GetMethods()
$op=($ex | ? {$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'})[0]
$ap=($ex | ? {$_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1'})[0]
function Wait-Op($o,$t){$k=$op.MakeGenericMethod($t).Invoke($null,@($o));[void]$k.Wait(60000);$k.Result}
$dir=Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync($To)) ([Windows.Storage.StorageFolder])
Get-ChildItem $From | ? {$_.Name -match $Match} | % {
  try {
  $in=Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($_.FullName)) ([Windows.Storage.StorageFile])
  $out=Wait-Op ($dir.CreateFileAsync($_.BaseName+'.'+$Kind,[Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  if($Kind -eq 'wav'){$p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateWav('High');$p.Audio=[Windows.Media.MediaProperties.AudioEncodingProperties]::CreatePcm(44100,2,16)}
  else{$p=[Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3('Low');$p.Audio=[Windows.Media.MediaProperties.AudioEncodingProperties]::CreateMp3($Rate,1,$Kbps*1000)}
  $m=New-Object Windows.Media.Transcoding.MediaTranscoder
  $r=Wait-Op ($m.PrepareFileTranscodeAsync($in,$out,$p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if(-not $r.CanTranscode){"$($_.Name) CANNOT $($r.FailureReason)"}else{$k=$ap.MakeGenericMethod([double]).Invoke($null,@($r.TranscodeAsync()));[void]$k.Wait(60000);"$($_.Name) ok $((Get-Item (Join-Path $To ($_.BaseName+'.'+$Kind))).Length)"}
  } catch {"$($_.Name) FAIL $($_.Exception.InnerException.Message)"}
}
