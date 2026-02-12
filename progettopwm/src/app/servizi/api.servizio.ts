import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';

// dichiariamo l'interfaccia utente
export interface User {
  username: string;
  password: string;
}

//erve per gestire la risposta dopo il login
export interface LoginResponse {
  message: string;
  user_id: string;
}

// partita che riceve l'API
export interface Game {
  game_id: string;
  status: string;
  max_players: number;
  current_players: number;
  creator: string;
}

// quando creo una partita vengono inviati questi dati
export interface CreateGameRequest {
  user_id: string;
  vs_cpu: boolean;
  max_players: number;
  max_cells: number;
  num_cells: number;
  cells?: any;
}

// stato di gioco ricevuto dall'API
export interface GameState {
  game: {
    id: string;
    status: string;
    current_turn: string;
    winner: string | null;
    creator: string;
    players: Array<{
      user_id: string;
      position: number;
      is_cpu: boolean;
      skip_turn: boolean;
    }>;
    special_cells: { [key: string]: { type: string; value: number } };
    max_cells: number;
    max_players?: number;
  };
}

// risposta che ricevo quando tiro il dado
export interface RollDiceResponse {
  message: string;
  dice: number;
  new_position: number;
}

@Injectable({
  providedIn: 'root',
})
export class ApiService {
  private baseUrl = environment.apiUrl; 

  constructor(private http: HttpClient) {}

  // REGISTRAZIONE:  invio le credenziali per registrare un nuovo utente
  register(user: User): Observable<any> {
    return this.http.post(`${this.baseUrl}/register`, user);
  }

  // LOGIN: invio le credenziali per effettuare l'accesso
  login(user: User): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, user);
  }

  // ottengo nome utente a partire dall'ID
  getUserById(userId: string): Observable<any> {
    return this.http.get(`${this.baseUrl}/get_username/${userId}`);
  }

  // CREAZIONE PARTITA: parametri per creare una nuova partita sul server
  createGame(gameData: CreateGameRequest): Observable<any> {
    return this.http.post(`${this.baseUrl}/create_game`, gameData);
  }

  // RICHIEDI PARTITE DISPONIBILI: qui puoi recuperare tutte le partite aperte a cui unirti
  getAvailableGames(userId: string): Observable<{ available_games: Game[]; count: number }> {
    return this.http.get<{ available_games: Game[]; count: number }>(`${this.baseUrl}/lista_games/${userId}`);
  }

  // UNISCITI A PARTITA: invia user_id e game_id per unirsi ad una partita
  joinGame(userId: string, gameId: string): Observable<any> {
    return this.http.post(`${this.baseUrl}/join_game`, {
      user_id: userId,
      game_id: gameId,
    });
  }

  // RICHIEDI STATO DI GIOCO:  stato aggiornato della partita
  getGameState(gameId: string): Observable<GameState> {
    return this.http.get<GameState>(`${this.baseUrl}/game_state/${gameId}`);
  }

  // TIRO DEL DADO: invia user_id e game_id e il server restituisce il risultato del tiro e la nuova posizione
  rollDice(userId: string, gameId: string): Observable<RollDiceResponse> {
    return this.http.post<RollDiceResponse>(`${this.baseUrl}/roll_dice`, {
      user_id: userId,
      game_id: gameId,
    });
  }
}
