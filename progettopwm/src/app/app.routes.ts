import { Routes } from '@angular/router';
import { autenticazioneControllo } from './servizi/autenticazione.controllo';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login/login.page').then((m) => m.LoginPage),
  },
  {
    path: 'registrazione',
    loadComponent: () => import('./auth/registrazione/registrazione.page').then((m) => m.RegistrazionePage),
  },
  {
    path: 'home',
    loadComponent: () => import('./home/home.page').then((m) => m.HomePage),
    canActivate: [autenticazioneControllo]
  },
  {
    path: 'gioco/:gameId',
    loadComponent: () => import('./gioco/gioco.page').then((m) => m.GiocoPage),
    canActivate: [autenticazioneControllo]
  },
  {
    path: 'unisciti-partita',
    loadComponent: () => import('./unisciti-partita/unisciti-partita.page').then((m) => m.UniscitiPartitaPage),
    canActivate: [autenticazioneControllo]
  },
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
];
