/**
 * Closes a sheet once it's out of sight. On a touch screen UI SDK moves a sheet by scrolling its full-screen host, and
 * ends a swipe 120px below the screen's edge: for that stretch the page looks free, but a touch on it lands on the host
 * and pulls the sheet back up. Here the host goes to its end as soon as nobody holds the sheet and it is off the screen.
 */
export function closeOutOfSight(sheet: HTMLElement | null) {
  const host = sheet?.parentElement;
  if (!sheet || !host) return undefined;
  let held = false;
  let swiped = false;
  let frame = 0;
  const check = () => {
    // where the scroll has put it: an opening sheet animates in on top of that
    if (held || !swiped || host.scrollTop <= 0 || sheet.offsetTop - host.scrollTop < innerHeight) return;
    swiped = false;
    // a scroller that can't scroll drops its momentum, which would carry on over the new place
    host.style.overflowY = 'hidden';
    host.scrollTop = 0;
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        host.style.overflowY = 'scroll';
      });
    });
  };
  const hold = () => {
    held = true;
  };
  const release = (event: TouchEvent) => {
    held = event.touches.length > 0;
    swiped = true;
    check();
  };
  const on = { passive: true } as const;
  host.addEventListener('scroll', check, on);
  host.addEventListener('touchstart', hold, on);
  host.addEventListener('touchend', release, on);
  host.addEventListener('touchcancel', release, on);
  return () => {
    cancelAnimationFrame(frame);
    host.removeEventListener('scroll', check);
    host.removeEventListener('touchstart', hold);
    host.removeEventListener('touchend', release);
    host.removeEventListener('touchcancel', release);
  };
}
