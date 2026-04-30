// ============================================================
// Speech-to-Text Service
// ============================================================
// Converts audio recordings to text using OpenAI Whisper API.
// 
// Setup: Keys are loaded from device storage via Settings screen.
// Cost: ~$0.006 per minute of audio (very cheap).
// ============================================================

import AsyncStorage from '@react-native-async-storage/async-storage';

async function getOpenAIKey(): Promise<string> {
  const key = await AsyncStorage.getItem('maya-openai-key');
  return key || '';
}

export async function transcribeAudio(audioUri: string): Promise<string> {
  const OPENAI_API_KEY = await getOpenAIKey();
  
  if (!OPENAI_API_KEY) {
    console.warn('No OpenAI API key set. Skipping transcription.');
    return '';
  }

  try {
    // Create form data with the audio file
    const formData = new FormData();
    
    // Determine the file extension and MIME type
    const fileExtension = audioUri.split('.').pop() || 'm4a';
    const mimeType = fileExtension === 'webm' ? 'audio/webm' 
      : fileExtension === 'wav' ? 'audio/wav'
      : 'audio/m4a';

    formData.append('file', {
      uri: audioUri,
      type: mimeType,
      name: `recording.${fileExtension}`,
    } as any);
    
    formData.append('model', 'whisper-1');
    formData.append('language', 'en');
    formData.append('response_format', 'text');
    
    // Optional: Add a prompt to guide transcription context
    formData.append('prompt', 
      'This is a person speaking casual thoughts, reminders, tasks, ' +
      'and personal reflections to their AI assistant Maya. ' +
      'Names that might appear: Ami, Dad, Mom.'
    );

    const response = await fetch('https://api.openai.com/v1/audio/transcriptions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${OPENAI_API_KEY}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.text();
      console.error('Whisper API error:', error);
      return '';
    }

    const text = await response.text();
    return text.trim();
  } catch (error) {
    console.error('Transcription failed:', error);
    return '';
  }
}
