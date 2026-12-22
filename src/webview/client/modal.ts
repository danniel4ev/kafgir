let opener: HTMLElement | null = null;

export function openModal(id: string): void {
  const modal = document.getElementById(id);
  if (!modal || modal.classList.contains('open')) return;
  // Going from one to the next keeps the way back to where it started.
  if (!document.querySelector('.modal-overlay.open')) opener = document.activeElement as HTMLElement;
  document.querySelectorAll('.modal-overlay.open').forEach((m) => m.classList.remove('open'));
  modal.classList.add('open');
  modal.querySelector<HTMLElement>('.modal-close-btn')?.focus();
}

export function closeModals(): void {
  const open = document.querySelectorAll('.modal-overlay.open');
  if (!open.length) return;
  open.forEach((m) => m.classList.remove('open'));
  opener?.focus();
}
