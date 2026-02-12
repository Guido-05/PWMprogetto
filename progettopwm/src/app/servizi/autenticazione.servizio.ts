import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class AutenticazioneServizio {
  // uso BehaviorSubject per memorizzare e tracciare l'utente corrente
  private currentUserSubject = new BehaviorSubject<string | null>(localStorage.getItem('user_id'));
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor() {}

  // setto l'utente per aggiornare localStorage 
  setUser(userId: string): void {
    localStorage.setItem('user_id', userId);
    this.currentUserSubject.next(userId);
  }

  //permette di recuperare subito l'utente corrente
  getCurrentUser(): string | null {
    return this.currentUserSubject.value;
  }

  // usato per fare il logout
  logout(): void {
    localStorage.removeItem('user_id');
    this.currentUserSubject.next(null);
  }

  // controlla  se un utente è loggato
  isLoggedIn(): boolean {
    return this.getCurrentUser() !== null;
  }
}
