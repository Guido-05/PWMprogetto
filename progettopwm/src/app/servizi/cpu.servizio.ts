import { Injectable } from '@angular/core';
import { ApiService } from './api.servizio';
import { GameService } from './gioco.servizio';

@Injectable({
  providedIn: 'root',
})
export class CpuService {
  // tiene traccia dei timer attivi per ogni CPU in ogni partita
  private cpuTimers: Map<string, any> = new Map();

  constructor(private apiService: ApiService, private gameService: GameService) {}

  // avvia il turno della CPU con un ritardo casuale 
  startCpuTurn(gameId: string, cpuUserId: string) {
    const delay = Math.random() * 3000 + 3000; // Attende tra 4 e 6 secondi prima di eseguire

    const timer = setTimeout(() => {
      this.executeCpuTurn(cpuUserId, gameId);
    }, delay);

    this.cpuTimers.set(`${gameId}-${cpuUserId}`, timer);
  }

  // esegue il turno della CPU chiamando l'API per il tiro del dado
  private executeCpuTurn(cpuUserId: string, gameId: string) {
    this.apiService.rollDice(cpuUserId, gameId).subscribe({
      next: (response) => {
        console.log(`La CPU ha tirato un ${response.dice}`);
        // aggiorna lo stato della partita 
        setTimeout(() => {
          this.gameService.forceRefresh();
        }, 1000);
      },
      error: (err) => {
        console.error('Errore durante il turno della CPU:', err);
      },
    });
  }

  // se finisce la partita o il turno della CPU viene saltato e ferma il timer
  stopCpuTimers(gameId: string) {
    this.cpuTimers.forEach((timer, key) => {
      if (key.startsWith(gameId)) {
        clearTimeout(timer);
        this.cpuTimers.delete(key);
      }
    });
  }

  // ferma e cancella tutti i timer attivi in caso di pulizia globale o logout
  clearAllTimers() {
    this.cpuTimers.forEach((timer) => clearTimeout(timer));
    this.cpuTimers.clear();
  }
}
