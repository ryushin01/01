/**
 * 다이얼이 한 칸 돌 때 나는 짧은 딸깍 소리. 소리 파일 없이 브라우저가 만들어 낸다.
 */
export function createTick() {
  const context = new AudioContext();
  let last = 0;
  return {
    play() {
      // 빠르게 돌 때 소리가 뭉치지 않게 사이를 둔다.
      if (context.currentTime - last < 0.045) return;
      last = context.currentTime;
      const wave = context.createOscillator();
      const volume = context.createGain();
      wave.type = "triangle";
      wave.frequency.setValueAtTime(1900, last);
      wave.frequency.exponentialRampToValueAtTime(700, last + 0.025);
      volume.gain.setValueAtTime(0.05, last);
      volume.gain.exponentialRampToValueAtTime(0.0001, last + 0.04);
      wave.connect(volume).connect(context.destination);
      wave.start(last);
      wave.stop(last + 0.05);
    },
    close: () => void context.close(),
  };
}
