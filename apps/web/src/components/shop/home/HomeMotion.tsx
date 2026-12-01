/**
 * ★ The home page's opening, in CSS so it plays from the first paint of the server HTML
 * (no waiting for React): each headline line rises out of its own mask (the parent clips
 * it), the lead and search settle in, then the three discovery modules arrive one after
 * another, each revealed upwards through a clip mask. About a second in all.
 * Transforms, clip-path and opacity only. Reduced motion: nothing moves.
 * Lives with the component (not globals.css); React hoists and dedupes the <style>.
 */
const CSS = `
@media (prefers-reduced-motion: no-preference) {
  [data-line] { animation: home-line 800ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  [data-line="2"] { animation-delay: 110ms; }
  [data-fade] { animation: home-fade 500ms cubic-bezier(0.16, 1, 0.3, 1) 320ms both; }
  [data-module] { animation: home-module 750ms cubic-bezier(0.2, 0.8, 0.2, 1) both; }
  [data-module="a"] { animation-delay: 380ms; }
  [data-module="b"] { animation-delay: 480ms; }
  [data-module="c"] { animation-delay: 580ms; }
}
@keyframes home-line { from { transform: translateY(105%); } }
@keyframes home-fade { from { opacity: 0; transform: translateY(8px); } }
@keyframes home-module {
  from { opacity: 0; transform: translateY(20px); clip-path: inset(10% 0 0 0); }
  to { clip-path: inset(0 0 0 0); }
}
`;

export function HomeMotion() {
  return (
    <style href="home-motion" precedence="default">
      {CSS}
    </style>
  );
}
