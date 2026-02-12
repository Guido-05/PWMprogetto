import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface GameControl {
  gameId: string;
  status: 'waiting' | 'started' | 'finished';
  maxPlayers?: number;
  startedBy?: string;
  startedAt?: Date;
  finishedReason?: 'creator_left' | 'insufficient_players' | 'normal_end';
}

@Injectable({
  providedIn: 'root',
})
export class GameControlService {
  // tengo traccia in tempo reale dei controlli delle partite
  private gameControlsSubject = new BehaviorSubject<GameControl[]>([]);
  public gameControls$ = this.gameControlsSubject.asObservable();

  private gameControls: GameControl[] = [];

  constructor() {
    this.loadGameControls(); // carica dallo storage appena avvio
  }

  // avviamo partita manualmente, aggiornando o creando un controllo 
  startGame(gameId: string, userId: string): void {
    const existingControl = this.gameControls.find((gc) => gc.gameId === gameId);

    if (existingControl) {
      existingControl.status = 'started';
      existingControl.startedBy = userId;
      existingControl.startedAt = new Date();
    } else {
      const gameControl: GameControl = {
        gameId,
        status: 'started',
        startedBy: userId,
        startedAt: new Date(),
      };
      this.gameControls.push(gameControl);
    }

    this.saveGameControls();
    this.gameControlsSubject.next([...this.gameControls]);
  }

  // terminimao una partita e aggiorna lo stato 
  finishGame(gameId: string, reason: 'creator_left' | 'insufficient_players' | 'normal_end'): void {
    const gameControl = this.gameControls.find((gc) => gc.gameId === gameId);

    if (gameControl) {
      gameControl.status = 'finished';
      gameControl.finishedReason = reason;
    } else {
      const newControl: GameControl = {
        gameId,
        status: 'finished',
        finishedReason: reason,
      };
      this.gameControls.push(newControl);
    }

    this.saveGameControls();
    this.gameControlsSubject.next([...this.gameControls]);
  }

  // controlliamo se una partita è stata avviata manualmente
  isGameStartedManually(gameId: string): boolean {
    const control = this.gameControls.find((gc) => gc.gameId === gameId);
    return control?.status === 'started';
  }

  // controllo se una partita è terminata 
  isGameFinishedByControl(gameId: string): boolean {
    const control = this.gameControls.find((gc) => gc.gameId === gameId);
    return control?.status === 'finished';
  }

  // mi restituisce i dettagli completi di controllo per una partita specifica
  getGameControl(gameId: string): GameControl | null {
    return this.gameControls.find((gc) => gc.gameId === gameId) || null;
  }

  // carica dallo storage e ricostruisce le date al riavvio dell'app
  private loadGameControls(): void {
    try {
      const stored = localStorage.getItem('gameControls');
      if (stored) {
        this.gameControls = JSON.parse(stored).map((gc: any) => ({
          ...gc,
          startedAt: gc.startedAt ? new Date(gc.startedAt) : undefined,
        }));
        this.gameControlsSubject.next([...this.gameControls]);
      }
    } catch (err) {
      console.error('Errore caricamento controlli partita:', err);
    }
  }

  // salviamo e modifiche su localStorage per mantenerle persistenti
  private saveGameControls(): void {
    try {
      localStorage.setItem('gameControls', JSON.stringify(this.gameControls));
    } catch (err) {
      console.error('Errore salvataggio controlli partita:', err);
    }
  }

  // puliamo completamente i controlli delle partite
  clearGameControls(): void {
    this.gameControls = [];
    localStorage.removeItem('gameControls');
    this.gameControlsSubject.next([]);
  }
}
