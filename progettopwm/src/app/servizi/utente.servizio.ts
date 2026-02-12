import { Injectable } from '@angular/core';
import { ApiService } from './api.servizio';
import { BehaviorSubject, Observable, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Injectable({ providedIn: 'root' })
export class UserNameService {
  private userNameCache = new Map<string, string>();
  private pendingRequests = new Map<string, Observable<string>>();
  private gameCreatorCache = new Map<string, string>();

  constructor(private apiService: ApiService) {}

  //Pensata da Guido(da confermare se va bbene) 
  //restituisce il nome utente associato a un dato userId.
  // SE il nome è già in cache, lo restituisce immediatamente
  // SE il nome è richiesto per il creatore della partita, viene salvato anche nella cache dei creatori.
  //SE il nome non è in cache, effettua una chiamata API per recuperarlo.
  getUserName(userId: string, isGameCreator: boolean = false): Observable<string> {
    if (userId.includes('CPU_') || userId.includes('cpu')) {
      return of('CPU');
    }

    if (isGameCreator && this.gameCreatorCache.has(userId)) {
      return of(this.gameCreatorCache.get(userId)!);
    }

    if (this.userNameCache.has(userId)) {
      const cachedName = this.userNameCache.get(userId)!;
      if (isGameCreator && !this.gameCreatorCache.has(userId)) {
        this.gameCreatorCache.set(userId, cachedName);
      }
      return of(cachedName);
    }

    if (this.pendingRequests.has(userId)) {
      return this.pendingRequests.get(userId)!;
    }

    const request = this.apiService.getUserById(userId).pipe(
      map((response: any) => {
        let username = response?.['Username cercato'] || response?.username || response?.name || response?.user_id || response?.id || 'Nome non trovato';
        this.userNameCache.set(userId, username);
        if (isGameCreator) {
          this.gameCreatorCache.set(userId, username);
        }
        this.pendingRequests.delete(userId);
        return username;
      }),
      catchError(() => {
        const fallbackName = 'Errore caricamento';
        this.userNameCache.set(userId, fallbackName);
        if (isGameCreator) {
          this.gameCreatorCache.set(userId, fallbackName);
        }
        this.pendingRequests.delete(userId);
        return of(fallbackName);
      })
    );

    this.pendingRequests.set(userId, request);
    return request;
  }

  //restituisce il nome del creatore della partita
  getGameCreatorName(userId: string): Observable<string> {
    return this.getUserName(userId, true);
  }
 
  //forza il caricamento del nome del creatore della partita se non presente in cache
  forceLoadGameCreator(userId: string): Observable<string> {
    if (userId.includes('CPU_') || userId.includes('cpu')) {
      return of('CPU');
    }
    if (this.gameCreatorCache.has(userId)) {
      return of(this.gameCreatorCache.get(userId)!);
    }
    return this.getUserName(userId, true);
  }
}
