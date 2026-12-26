import speech_recognition as sr
from gtts import gTTS
import pygame
import tempfile


# -----------------------------
# SPEECH → TEXT
# -----------------------------

def listen_to_user():

    recognizer = sr.Recognizer()

    try:
        with sr.Microphone() as source:

            print("🎤 Listening...")
            recognizer.adjust_for_ambient_noise(source)

            audio = recognizer.listen(source)

        text = recognizer.recognize_google(audio)

        print("User:", text)

        return text

    except Exception as e:

        print("Voice error:", e)

        return None


# -----------------------------
# TEXT → SPEECH
# -----------------------------

def speak_answer(text):

    try:

        tts = gTTS(text=text, lang="en")

        with tempfile.NamedTemporaryFile(delete=False, suffix=".mp3") as fp:
            temp_audio = fp.name

        tts.save(temp_audio)

        pygame.mixer.init()
        pygame.mixer.music.load(temp_audio)
        pygame.mixer.music.play()

        while pygame.mixer.music.get_busy():
            continue

    except Exception as e:

        print("Speech output error:", e)