import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface ClosedGame {
  gameId: string;
  closedBy: string;
  closedAt: Date;
  reason: string;
}
// Questo servizio tiene traccia delle partite chiuse
@Injectable({
  providedIn: 'root',
})

export class GameClosureService {
  //  tengo traccia in diretta dei giochi chiusi, così chi ascolta può aggiornarsi subito
  private closedGamesSubject = new BehaviorSubject<ClosedGame[]>([]);
  public closedGames$ = this.closedGamesSubject.asObservable();

  // lista dei giochi chiusi che viene usata internamente per controlli veloci
  private closedGames: ClosedGame[] = [];

  constructor() {
 //recupera subito le partite chiuse salvate in locale
    this.loadClosedGames();
  }

  // metodo per chiudere una partita
  closeGame(gameId: string, userId: string, reason: string = 'Chiusa manualmente'): void {
    const closedGame: ClosedGame = {
      gameId,
      closedBy: userId,
      closedAt: new Date(),
      reason,
    };

    this.closedGames.push(closedGame);
    this.saveClosedGames();
    this.closedGamesSubject.next([...this.closedGames]);
  }

  // verifica se una partita risulta già chiusa
  isGameClosed(gameId: string): boolean {
    return this.closedGames.some((game) => game.gameId === gameId);
  }

  // recupero i dettagli di una partita chiusa
  getClosedGameInfo(gameId: string): ClosedGame | null {
    return this.closedGames.find((game) => game.gameId === gameId) || null;
  }

  // carica le partite chiuse precedentemente salvate su localStorage
  private loadClosedGames(): void {
    try {
      const data = localStorage.getItem('closedGames');
      if (data) {
        this.closedGames = JSON.parse(data).map((game: any) => ({
          ...game,
          closedAt: new Date(game.closedAt),
        }));
        this.closedGamesSubject.next([...this.closedGames]);
      }
    } catch (err) {
      console.error('Non riesco a caricare le partite chiuse:', err);
    }
  }

  // salva le partite chiuse 
  private saveClosedGames(): void {
    try {
      localStorage.setItem('closedGames', JSON.stringify(this.closedGames));
    } catch (err) {
      console.error('Non riesco a salvare le partite chiuse:', err);
    }
  }

  // pulisce l'elenco delle partite chiuse e cancella dal localStorage
  clearClosedGames(): void {
    this.closedGames = [];
    localStorage.removeItem('closedGames');
    this.closedGamesSubject.next([]);
  }
}
