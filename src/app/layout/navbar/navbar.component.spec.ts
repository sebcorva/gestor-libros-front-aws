import { TestBed } from '@angular/core/testing';

import { AuthService } from '../../services/auth.service';
import { configurarComponente, escribir } from '../../testing/configurar';
import { sesionPrueba } from '../../testing/datos-prueba';
import { NavbarComponent } from './navbar.component';

describe('NavbarComponent', () => {
  /** Textos de los items del menu del usuario (dropdown). */
  function itemsMenu(el: HTMLElement): string[] {
    return [...el.querySelectorAll('.dropdown-item')].map(item => item.textContent!.trim());
  }

  it('sin sesión ofrece iniciar sesión y registrarse', async () => {
    const { el } = await configurarComponente(NavbarComponent);
    expect(el.textContent).toContain('Iniciar sesión');
    expect(el.textContent).toContain('Regístrate');
    expect(el.textContent).not.toContain('Cerrar sesión');
  });

  it('a un USUARIO sin premium le ofrece hacerse premium, pero no publicar ni administrar', async () => {
    const { fixture, el } = await configurarComponente(NavbarComponent);
    TestBed.inject(AuthService).guardarSesion(sesionPrueba({ rol: 'USUARIO', premium: false }));
    await fixture.whenStable();

    const items = itemsMenu(el);
    expect(el.textContent).toContain('Ana Pérez');
    expect(items).toContain('Hazte premium');
    expect(items).not.toContain('Publicar reseña');
    expect(items).not.toContain('Administrar usuarios');
  });

  it('a un ADMIN premium le muestra publicar y administrar, sin ofrecer premium', async () => {
    const { fixture, el } = await configurarComponente(NavbarComponent);
    TestBed.inject(AuthService).guardarSesion(sesionPrueba({ rol: 'ADMIN', premium: true }));
    await fixture.whenStable();

    const items = itemsMenu(el);
    expect(items).toContain('Publicar reseña');
    expect(items).toContain('Administrar usuarios');
    expect(items).not.toContain('Hazte premium');
    expect(el.querySelector('.bi-star-fill')).not.toBeNull();
  });

  it('cerrar sesión borra la sesión y vuelve al inicio', async () => {
    const { fixture, el, router } = await configurarComponente(NavbarComponent);
    const auth = TestBed.inject(AuthService);
    auth.guardarSesion(sesionPrueba());
    await fixture.whenStable();

    const cerrar = [...el.querySelectorAll<HTMLButtonElement>('button.dropdown-item')]
      .find(boton => boton.textContent!.includes('Cerrar sesión'))!;
    cerrar.click();
    await fixture.whenStable();

    expect(auth.autenticado()).toBe(false);
    expect(router.navigateByUrl).toHaveBeenCalledWith('/');
    expect(el.textContent).toContain('Iniciar sesión');
  });

  it('buscar navega al inicio con el texto sin espacios sobrantes', async () => {
    const { fixture, el, router } = await configurarComponente(NavbarComponent);
    escribir(el, '#busqueda', '  Borges  ');
    await fixture.whenStable();

    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(router.navigate).toHaveBeenCalledWith(['/'], { queryParams: { q: 'Borges' } });
  });

  it('una búsqueda vacía navega al inicio sin filtro', async () => {
    const { el, router } = await configurarComponente(NavbarComponent);
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    expect(router.navigate).toHaveBeenCalledWith(['/'], { queryParams: {} });
  });

  it('el botón del menú móvil lo abre, y al navegar se cierra solo', async () => {
    const { fixture, el, router } = await configurarComponente(NavbarComponent);
    const boton = el.querySelector<HTMLButtonElement>('.navbar-toggler')!;
    const menu = el.querySelector('#menu-principal')!;

    boton.click();
    await fixture.whenStable();
    expect(menu.classList).toContain('show');
    expect(boton.getAttribute('aria-expanded')).toBe('true');

    // Navegacion real (el helper deja navigateByUrl simulado): dispara NavigationEnd
    vi.mocked(router.navigateByUrl).mockRestore();
    await router.navigateByUrl('/');
    await fixture.whenStable();
    expect(menu.classList).not.toContain('show');
  });
});
