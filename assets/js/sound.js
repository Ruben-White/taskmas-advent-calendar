export function createPaperSounds({ opening, closing, toggle, status }) {
  const players = [opening, closing];
  let soundRequest = 0;

  function stop() {
    soundRequest += 1;
    players.forEach((sound) => {
      sound.pause();
      sound.currentTime = 0;
    });
  }

  function reportError(error) {
    console.error("Unable to play the paper sound:", error);
    toggle.checked = false;
    status.textContent = "Paper sounds are unavailable. You can try enabling them again.";
  }

  function play(open) {
    stop();
    if (!toggle.checked) return;

    const request = soundRequest;
    const sound = open ? opening : closing;
    sound.play().catch((error) => {
      if (error.name === "AbortError" && request !== soundRequest) return;
      reportError(error);
    });
  }

  players.forEach((sound) => {
    sound.volume = 0.45;
    sound.addEventListener("error", () => reportError(sound.error));
  });

  toggle.addEventListener("change", () => {
    stop();
    status.textContent = "";
  });

  return { play, stop };
}
