Pod::Spec.new do |s|
  s.name = 'MangalVoiceTranscription'
  s.version = '1.0.0'
  s.summary = 'Local recording conversion for Mangal dictation.'
  s.author = 'Braio AI'
  s.homepage = 'https://braio.ai'
  s.platform = :ios, '18.0'
  s.source = { :path => '.' }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.source_files = '*.swift'
  s.frameworks = 'AudioToolbox'
end
