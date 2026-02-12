import { Injectable } from '@angular/core';
import { BehaviorSubject, interval, Subscription } from 'rxjs';
import { ApiService, GameState } from './api.servizio';
import { GameClosureService } from './chiusura-gioco.servizio';
import { GameControlService } from './controlliSulGioco.servizio';
import { UserNameService } from './utente.servizio';

@Injectable({
  providedIn: 'root'
})


export class GameService {
  private gameStateSubject = new BehaviorSubject<GameState | null>(null);
  public gameState$ = this.gameStateSubject.asObservable();
  
  private pollingSubscription?: Subscription;
  private currentGameId: string | null = null;
  constructor(
    private apiService: ApiService,
    private gameClosureService: GameClosureService,
    private gameControlService: GameControlService,
    private userNameService: UserNameService
  ) {}


  startGamePolling(gameId: string) {
    this.currentGameId = gameId;
    this.loadGameState();
    
    // poll ogni 4 secondi per aggiornare lo stato del gioco
    this.pollingSubscription = interval(4000).subscribe(() => {
      this.loadGameState();
    });
  }

  private preloadGameCreator(gameState: GameState) {
    //  nome del creatore per vedere che sia sempre disponibile (NON PIU USATO)
    if (gameState.game.creator) {
      this.userNameService.forceLoadGameCreator(gameState.game.creator).subscribe();
    }
  }

  // ferma il polling e resetta lo stato del gioco 
  // se il gioco è chiuso localmente, lo stato viene aggiornato
  stopGamePolling() {
    if (this.pollingSubscription) {
      this.pollingSubscription.unsubscribe();
      this.pollingSubscription = undefined;
    }
    this.currentGameId = null;
    this.gameStateSubject.next(null);
  }  private loadGameState() {
    if (!this.currentGameId) return;

    this.apiService.getGameState(this.currentGameId).subscribe({
      next: (gameState) => {
        let modifiedGameState = gameState;

        // controlla se il gioco è stato chiuso localmente
        if (this.gameClosureService.isGameClosed(this.currentGameId!)) {
          modifiedGameState = {
            ...gameState,
            game: {
              ...gameState.game,
              status: 'finished',
              winner: null
            }
          };
        }
        // controllo se il gioco è stato avviato manualmente
        else if (this.gameControlService.isGameStartedManually(this.currentGameId!)) {
          // caricp lo stato locale se disponibile
          const localState = this.loadLocalGameState();
          if (localState) {
            modifiedGameState = localState;
          } else {
            // uso lo stato del server ma modificalo per mostrare come "ongoing"
            modifiedGameState = {
              ...gameState,
              game: {
                ...gameState.game,
                status: 'ongoing'
              }
            };
          }
        }
        // controllo se il gioco è stato finito dal controllo locale
        else if (this.gameControlService.isGameFinishedByControl(this.currentGameId!)) {
          const control = this.gameControlService.getGameControl(this.currentGameId!);
          const winner = control?.finishedReason === 'insufficient_players' ? 
                        this.getLastRemainingPlayer(gameState) : null;
          
          modifiedGameState = {
            ...gameState,
            game: {
              ...gameState.game,
              status: 'finished',
              winner: winner
            }
          };
        }

        // precarica il nome del creatore
        this.preloadGameCreator(modifiedGameState);
        
        this.gameStateSubject.next(modifiedGameState);
      },
      error: (error) => {
        console.error('Error loading game state:', error);
      }
    });
  }

  private getLastRemainingPlayer(gameState: GameState): string | null {
    // se c'è solo un giocatore rimasto (esclusa la CPU), quello è il vincitore
    const humanPlayers = gameState.game.players.filter(p => !p.is_cpu);
    return humanPlayers.length === 1 ? humanPlayers[0].user_id : null;
  }

  getCurrentGameState(): GameState | null {
    return this.gameStateSubject.value;
  }

  forceRefresh() {
    this.loadGameState();
  }

  closeGameLocally(gameId: string, userId: string): void {
    this.gameClosureService.closeGame(gameId, userId);
    // aggiorna lo stato
    this.loadGameState();
  }

  isGameClosedLocally(gameId: string): boolean {
    return this.gameClosureService.isGameClosed(gameId);
  }

  startGameManually(gameId: string, userId: string): void {
    this.gameControlService.startGame(gameId, userId);
    this.loadGameState();
  }

  finishGameByControl(gameId: string, reason: 'creator_left' | 'insufficient_players' | 'normal_end'): void {
    this.gameControlService.finishGame(gameId, reason);
    this.loadGameState();
  }

  isGameStartedManually(gameId: string): boolean {
    return this.gameControlService.isGameStartedManually(gameId);
  }

  updateLocalGameState(gameState: GameState): void {
    this.gameStateSubject.next(gameState);
    
    // salva lo stato modificato se il gioco è gestito localmente
    if (this.currentGameId && this.gameControlService.isGameStartedManually(this.currentGameId)) {
      this.saveLocalGameState(gameState);
    }
  }

  private saveLocalGameState(gameState: GameState): void {
    try {
      const key = `localGameState_${this.currentGameId}`;
      localStorage.setItem(key, JSON.stringify(gameState));
    } catch (error) {
      console.error('Error saving local game state:', error);
    }
  }

  private loadLocalGameState(): GameState | null {
    try {
      if (!this.currentGameId) return null;
      
      const key = `localGameState_${this.currentGameId}`;
      const stored = localStorage.getItem(key);
      return stored ? JSON.parse(stored) : null;
    } catch (error) {
      console.error('Error loading local game state:', error);
      return null;
    }
  }
}
