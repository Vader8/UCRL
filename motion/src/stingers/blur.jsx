import { createContext, useContext } from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';

/*
 * Розмиття в русі: кадр складається з samples підкадрів, рівномірно розкладених навколо поточного.
 * Власна версія замість CameraMotionBlur: та на перших кадрах зменшує кількість підкадрів
 * (швидкий старт стінгера розпадається на сходинки) і зайвий раз малює сцену.
 * Компоненти всередині беруть час через useF(), а не useCurrentFrame().
 */
const Time = createContext(null);

export const useF = () => {
  const frame = useCurrentFrame();
  const t = useContext(Time);
  return t === null ? frame : t;
};

// Вага підкадрів: м'яке вікно (середина важливіша за краї, як у кінозатвора). Ваги цілі й у сумі
// дають рівно 255, тому закритий екран лишається непрозорим; різні ваги ще й не дають похибкам
// 8-бітного округлення накопичуватись в один бік (з однаковими кольори помітно пливуть).
const weights = (n) => {
  const w = Array.from({ length: n }, (_, i) => 0.35 + Math.sin((Math.PI * (i + 0.5)) / n) ** 2);
  const sum = w.reduce((a, b) => a + b, 0);
  let acc = 0;
  let prev = 0;
  return w.map((v) => {
    acc += (v / sum) * 255;
    const k = Math.round(acc) - prev;
    prev += k;
    return k / 255;
  });
};

// still — проміжки кадрів [від, до], де рух настільки повільний, що розмиття не потрібне
export const Blur = ({ samples = 17, shutter = 180, still = [], children }) => {
  const f = useCurrentFrame();
  if (still.some(([a, b]) => f >= a && f <= b)) return <AbsoluteFill>{children}</AbsoluteFill>;
  return (
    <AbsoluteFill style={{ isolation: 'isolate' }}>
      {weights(samples).map((w, i) => (
        <AbsoluteFill key={i} style={{ mixBlendMode: 'plus-lighter', filter: `opacity(${w})` }}>
          <Time.Provider value={f + ((i + 0.5) / samples - 0.5) * (shutter / 360)}>{children}</Time.Provider>
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
