// El archivo principal de un ejemplo también se abre y se oculta
document.querySelectorAll<HTMLButtonElement>('[data-pliega]').forEach((b) => { b.onclick = () => { const cod = b.closest('.ed')!.querySelector<HTMLElement>(':scope > .cod')!; cod.hidden = !cod.hidden; b.setAttribute('aria-expanded', String(!cod.hidden)); }; });
export {};
