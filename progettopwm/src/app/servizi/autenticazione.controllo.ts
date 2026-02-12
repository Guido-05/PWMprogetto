import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AutenticazioneServizio } from './autenticazione.servizio';

// E' una protezione per verificare se l'utente ha effettuato l'accesso prima di consentire l'accesso a determinati percorsi.
// in questo modo se l'utente non ha effettuato l'accesso, viene reindirizzato alla pagina di login.
export const autenticazioneControllo: CanActivateFn = (route, state) => {
  const autenticazioneServizio = inject(AutenticazioneServizio);
  const router = inject(Router);

  if (autenticazioneServizio.isLoggedIn()) {
    return true;
  } else {
    router.navigate(['/login']);
    return false;
  }
};
