const header = document.querySelector('.header');
const menuButton = header?.querySelector('.menu-btn');
const menu = header?.querySelector('.header-menu');

if (header && menuButton && menu) {
    const setMenuOpen = (isOpen) => {
        header.classList.toggle('menu-open', isOpen);
        menuButton.setAttribute('aria-expanded', String(isOpen));
    };

    menuButton.addEventListener('click', () => {
        setMenuOpen(menuButton.getAttribute('aria-expanded') !== 'true');
    });

    menu.addEventListener('click', (event) => {
        if (event.target.closest('a')) setMenuOpen(false);
    });

    document.addEventListener('click', (event) => {
        if (!header.contains(event.target)) setMenuOpen(false);
    });

    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape') setMenuOpen(false);
    });

    window.matchMedia('(min-width: 1051px)').addEventListener('change', (event) => {
        if (event.matches) setMenuOpen(false);
    });
}
