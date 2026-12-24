# Turns every WAV in $From into an MP3 in $To with the encoder built into Windows. Nothing to install.
param([string]$From, [string]$To, [int]$Rate = 112000)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[void][Windows.Media.Transcoding.MediaTranscoder, Windows.Media, ContentType = WindowsRuntime]
[void][Windows.Media.MediaProperties.MediaEncodingProfile, Windows.Media, ContentType = WindowsRuntime]
[void][Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
[void][Windows.Storage.StorageFolder, Windows.Storage, ContentType = WindowsRuntime]
$ext = [System.WindowsRuntimeSystemExtensions].GetMethods()
$asOp = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$asAct = ($ext | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncActionWithProgress`1' })[0]
function Wait-Op($op, $type) { $t = $asOp.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }
New-Item -ItemType Directory -Force $To | Out-Null
$folder = Wait-Op ([Windows.Storage.StorageFolder]::GetFolderFromPathAsync((Resolve-Path $To).Path)) ([Windows.Storage.StorageFolder])
$coder = New-Object Windows.Media.Transcoding.MediaTranscoder
$bad = 0; $n = 0; $bytes = 0
foreach ($w in Get-ChildItem $From -Filter *.wav) {
  $src = Wait-Op ([Windows.Storage.StorageFile]::GetFileFromPathAsync($w.FullName)) ([Windows.Storage.StorageFile])
  $dst = Wait-Op ($folder.CreateFileAsync($w.BaseName + '.mp3', [Windows.Storage.CreationCollisionOption]::ReplaceExisting)) ([Windows.Storage.StorageFile])
  $p = [Windows.Media.MediaProperties.MediaEncodingProfile]::CreateMp3([Windows.Media.MediaProperties.AudioEncodingQuality]::Medium)
  $stereo = $w.Name -like 'music-*' -or $w.Name -like 'amb-*'
  $p.Audio.ChannelCount = $(if ($stereo) { 2 } else { 1 }); $p.Audio.Bitrate = $(if ($w.Name -like 'music-*') { 128000 } elseif ($stereo) { 96000 } else { 96000 })
  $r = Wait-Op ($coder.PrepareFileTranscodeAsync($src, $dst, $p)) ([Windows.Media.Transcoding.PrepareTranscodeResult])
  if (-not $r.CanTranscode) { Write-Output "FAILED $($w.Name): $($r.FailureReason)"; $bad++; continue }
  $asAct.MakeGenericMethod([double]).Invoke($null, @($r.TranscodeAsync())).Wait()
  $n++; $bytes += (Get-Item (Join-Path $To ($w.BaseName + '.mp3'))).Length
}
Write-Output "$n MP3 files, $([math]::Round($bytes / 1KB)) KB, $bad failed"
