import { EnvironmentInjector, runInInjectionContext } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot, CanActivateFn, GuardResult, Router, RouterStateSnapshot, UrlTree, provideRouter,
} from '@angular/router';

import { ALMACENAMIENTO, AuthService } from '../services/auth.service';
import { StorageMemoria, sesionPrueba } from '../testing/datos-prueba';
import { adminGuard, authGuard, invitadoGuard, publicarGuard } from './guards';

describe('guards de rutas', () => {
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ALMACENAMIENTO, useValue: new StorageMemoria() }],
    });
    auth = TestBed.inject(AuthService);
  });

  /** Ejecuta el guard como lo haria el router, intentando entrar a la URL indicada. */
  function ejecutar(guard: CanActivateFn, url = '/destino'): GuardResult {
    const estado = { url } as RouterStateSnapshot;
    return runInInjectionContext(TestBed.inject(EnvironmentInjector), () =>
      guard({} as ActivatedRouteSnapshot, estado),
    ) as GuardResult;
  }

  /** Convierte el UrlTree de una redireccion a texto, p. ej. "/login?returnUrl=%2Fperfil". */
  function redireccion(resultado: GuardResult): string {
    expect(resultado).toBeInstanceOf(UrlTree);
    return TestBed.inject(Router).serializeUrl(resultado as UrlTree);
  }

  describe('authGuard', () => {
    it('deja pasar con sesión vigente', () => {
      auth.guardarSesion(sesionPrueba());
      expect(ejecutar(authGuard)).toBe(true);
    });

    it('sin sesión manda al login recordando la URL', () => {
      expect(redireccion(ejecutar(authGuard, '/perfil'))).toBe('/login?returnUrl=%2Fperfil');
    });

    it('con el token vencido cierra la sesión y manda al login', () => {
      auth.guardarSesion(sesionPrueba({}, -60));
      expect(redireccion(ejecutar(authGuard, '/perfil'))).toBe('/login?returnUrl=%2Fperfil');
      expect(auth.autenticado()).toBe(false);
    });
  });

  describe('adminGuard', () => {
    it('deja pasar a un ADMIN', () => {
      auth.guardarSesion(sesionPrueba({ rol: 'ADMIN' }));
      expect(ejecutar(adminGuard)).toBe(true);
    });

    it('a un USUARIO lo manda al inicio', () => {
      auth.guardarSesion(sesionPrueba({ rol: 'USUARIO' }));
      expect(redireccion(ejecutar(adminGuard))).toBe('/');
    });

    it('sin sesión manda al login recordando la URL', () => {
      expect(redireccion(ejecutar(adminGuard, '/admin/usuarios'))).toBe('/login?returnUrl=%2Fadmin%2Fusuarios');
    });
  });

  describe('publicarGuard', () => {
    it('deja pasar a un usuario premium', () => {
      auth.guardarSesion(sesionPrueba({ premium: true }));
      expect(ejecutar(publicarGuard)).toBe(true);
    });

    it('deja pasar a un ADMIN aunque no sea premium', () => {
      auth.guardarSesion(sesionPrueba({ rol: 'ADMIN', premium: false }));
      expect(ejecutar(publicarGuard)).toBe(true);
    });

    it('a un USUARIO sin premium lo manda a hacerse premium', () => {
      auth.guardarSesion(sesionPrueba({ premium: false }));
      expect(redireccion(ejecutar(publicarGuard))).toBe('/premium?motivo=publicar');
    });

    it('sin sesión manda al login recordando la URL', () => {
      expect(redireccion(ejecutar(publicarGuard, '/resenas/nueva'))).toBe('/login?returnUrl=%2Fresenas%2Fnueva');
    });
  });

  describe('invitadoGuard', () => {
    it('sin sesión deja ver login, registro y recuperar', () => {
      expect(ejecutar(invitadoGuard)).toBe(true);
    });

    it('con sesión manda al inicio', () => {
      auth.guardarSesion(sesionPrueba());
      expect(redireccion(ejecutar(invitadoGuard))).toBe('/');
    });
  });
});
