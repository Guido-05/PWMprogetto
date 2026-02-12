import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import {
  IonContent,
  IonHeader,
  IonTitle,
  IonToolbar,
  IonCard,
  IonCardHeader,
  IonCardTitle,
  IonCardContent,
  IonButton,
  IonIcon,
  IonButtons,
  IonBadge,
  IonList,
  IonItem,
  IonLabel,
  LoadingController,
  AlertController
} from '@ionic/angular/standalone';
import { ApiService, GameState } from '../servizi/api.servizio';
import { AutenticazioneServizio } from '../servizi/autenticazione.servizio';
import { GameService } from '../servizi/gioco.servizio';
import { CpuService } from '../servizi/cpu.servizio';
import { UserNameService } from '../servizi/utente.servizio';
import { GameControlService } from '../servizi/controlliSulGioco.servizio';
import { addIcons } from 'ionicons';
import {
  homeOutline,
  peopleOutline,
  gameControllerOutline,
  starOutline,
  logoIonitron
} from 'ionicons/icons';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-gioco',
  templateUrl: './gioco.page.html',
  styleUrls: ['./gioco.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    IonContent,
    IonHeader,
    IonTitle,
    IonToolbar,
    IonCard,
    IonCardHeader,
    IonCardTitle,
    IonCardContent,
    IonButton,
    IonIcon,
    IonButtons,
    IonBadge,
    IonList,
    IonItem,
    IonLabel
  ]
})
export class GiocoPage implements OnInit, OnDestroy {
  gameId: string = '';
  currentUserId: string | null = null;
  gameState: GameState | null = null;
  board: number[] = [];
  loading = false;
  diceValue: number | null = null;
  isRolling = false;
  userNames: { [key: string]: string } = {};

  private gameStateSubscription?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private apiService: ApiService,
    private authService: AutenticazioneServizio,
    private gameService: GameService,
    private cpuService: CpuService,
    private userNameService: UserNameService,
    private gameControlService: GameControlService,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) {
    addIcons({
      homeOutline,
      peopleOutline,
      gameControllerOutline,
      starOutline,
      logoIonitron
    });
  }

  ngOnInit() {
    this.gameId = this.route.snapshot.paramMap.get('gameId') || '';
    this.currentUserId = this.authService.getCurrentUser();

    if (!this.currentUserId) {
      this.router.navigate(['/login']);
      return;
    }

    this.initializeBoard();
    this.loadGameState();
    this.setupGameStateSubscription();
  }

  ngOnDestroy() {
    if (this.gameStateSubscription) {
      this.gameStateSubscription.unsubscribe();
    }
  }

  private initializeBoard() {
    this.board = Array.from({ length: 64 }, (_, i) => i);
  }

  private loadGameState() {
    this.loading = true;
    this.apiService.getGameState(this.gameId).subscribe({
      next: (state) => {
        const previousState = this.gameState;
        this.gameState = state;
        this.loading = false;
        this.loadUserNames(state);

        if (previousState) {
          this.handlePlayerChanges(state, previousState);
          this.handleCpuTurn(state, previousState);
        }
      },
      error: (error) => {
        this.loading = false;
        console.error('Errore nel caricamento dello stato del gioco:', error);
      }
    });
  }
// sottoscrizione per gli aggiornamenti dello stato del gioco
  private setupGameStateSubscription() {
    this.gameStateSubscription = this.gameService.gameState$.subscribe(state => {
      if (state && state.game.id === this.gameId) {
        const previousState = this.gameState;
        this.gameState = state;
        this.loadUserNames(state);

        if (previousState) {
          this.handlePlayerChanges(state, previousState);
          this.handleCpuTurn(state, previousState);
        }
      }
    });

    this.gameService.startGamePolling(this.gameId);
  }
// aggiorna lo stato del gioco
  private handlePlayerChanges(currentState: GameState, previousState: GameState) {
    const previousHumanPlayers = previousState.game.players.filter(p => !p.is_cpu).length;
    const currentHumanPlayers = currentState.game.players.filter(p => !p.is_cpu).length;

    if (currentHumanPlayers === 1 && previousHumanPlayers > 1) {
      console.log('Rimane solo un giocatore');
    }
  }

  // carico i nomi degli utenti per tutti i giocatori della partita
  private loadUserNames(gameState: GameState) {
    const userIds = gameState.game.players.map(p => p.user_id);
    const creatorId = gameState.game.creator;
    
    console.log('Caricamento degli username dei giocatori:', userIds);
    console.log('Username attuale:', this.userNames);
    
    userIds.forEach(userId => {
      if (!this.userNames[userId] && !userId.includes('CPU_') && !userId.includes('cpu')) {
        console.log(`Loading username for user_id: ${userId}, is creator: ${userId === creatorId}`);
        
        // se questo userId è il creatore usa il metodo speciale
        //(non lo uso piu nella versione attuale, dato che l'abbiamo pensata diversamente)
        const isCreator = userId === creatorId;
        const method = isCreator ? 
          this.userNameService.getGameCreatorName(userId) : 
          this.userNameService.getUserName(userId);
          
        method.subscribe({
          next: (name) => {
            console.log(`Username caricato per ${userId} cioe': ${name}`);
            this.userNames[userId] = name;
          },
          error: (error) => {
            console.error(`Errore caricamento per ${userId}:`, error);
            this.userNames[userId] = `Player_${userId.substring(0, 4)}`;
          }
        });
      } else if (userId.includes('CPU_') || userId.includes('cpu')) {
        this.userNames[userId] = 'CPU';
        console.log(`Nome CPU ${userId}`);
      }
    });
  }

  // gestisco il turno della CPU per capire se il giocatore corrente è la CPU o meno
  private handleCpuTurn(currentState: GameState, previousState: GameState | null) {
    const currentPlayer = currentState.game.players.find(p => p.user_id === currentState.game.current_turn);

    if (currentPlayer && currentPlayer.is_cpu) {
      const previousPlayer = previousState?.game.players.find(p => p.user_id === previousState.game.current_turn);

      if (!previousState || previousPlayer?.user_id !== currentPlayer.user_id) {
        console.log('Turno CPU iniziato');
        this.showCpuThinking();
        this.cpuService.startCpuTurn(this.gameId, currentPlayer.user_id);
      }
    }
  }

  // mostro il messaggio di attesa della CPU dicendo che sta passando facendo passare del tempo
  private async showCpuThinking() {
    const alert = await this.alertCtrl.create({
      header: 'CPU sta pensando...',
      message: 'Il computer sta per tirare il dado!',
      buttons: ['OK'],
      cssClass: 'custom-alert'
    });
    await alert.present();

    setTimeout(() => {
      alert.dismiss();
    }, 4000);
  }
  // controllo se la casella è speciale (back o skip)
  async rollDice() {
    if (!this.currentUserId || !this.gameState) return;

    if (this.gameState.game.current_turn !== this.currentUserId) {
      const alert = await this.alertCtrl.create({
        header: 'Non è il tuo turno',
        message: 'Aspetta il tuo turno per tirare il dado!',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    if (this.gameState.game.status === 'finished') {
      const alert = await this.alertCtrl.create({
        header: 'Partita terminata',
        message: 'Questa partita è già finita!',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    this.isRolling = true;
    this.diceValue = null;

    const diceAnimation = setInterval(() => {
      this.diceValue = Math.floor(Math.random() * 6) + 1;
    }, 100);

    setTimeout(() => {
      clearInterval(diceAnimation);
      this.performDiceRoll();
    }, 1000);
  }
// metodo per tirare il dado e gestire le penalità
  performDiceRoll() {
    if (!this.currentUserId) return;

    this.apiService.rollDice(this.currentUserId, this.gameId).subscribe({
      next: async (response) => {
        this.diceValue = response.dice;
        this.isRolling = false;

        // calcola dove il giocatore DOVREBBE andare con il dado (prima delle penalità)
        const currentPlayer = this.gameState?.game.players.find(p => p.user_id === this.currentUserId);
        const currentPosition = currentPlayer?.position || 0;
        const expectedPosition = Math.min(currentPosition + response.dice, 63);

        // PRIMA: Controlla se la posizione ATTESA (con il dado) è una casella "back"
        if (this.isSpecialCell(expectedPosition)) {
          const specialType = this.getSpecialCellType(expectedPosition);
          if (specialType === 'back') {
            await this.showBackPenaltyMessage(expectedPosition);
          }
        }

        // mostra il risultato del dado
        this.showDiceResult(response);

        // DOPO: Mostra il messaggio di penalità "skip" se necessario (sulla posizione finale)
        if (response.message !== 'Turn skipped due to penalty') {
          if (response.new_position !== undefined && this.isSpecialCell(response.new_position)) {
            const specialType = this.getSpecialCellType(response.new_position);
            if (specialType === 'skip') {
              await this.showSkipPenaltyMessage(response.new_position);
            }
          }
        }

        setTimeout(() => {
          this.gameService.forceRefresh();
        }, 1000);
      },
      error: async (error) => {
        this.isRolling = false;
        const alert = await this.alertCtrl.create({
          header: 'Errore',
          message: error.error?.error || 'Errore nel tirare il dado',
          buttons: ['OK']
        });
        await alert.present();
      }
    });
  }

  async showDiceResult(result: any) {
    if (result.message === 'Turn skipped due to penalty') {
      const alert = await this.alertCtrl.create({
        header: 'STOP!',
        message: `Mi dispiace ma devi scontare la penalita! Il turno viene saltato automaticamente. Aspetta il prossimo turno per muoverti!`,
        buttons: ['Va bene, aspetto!'],
        cssClass: 'custom-alert'
      });
      await alert.present();
      return;
    }

    let message = `Hai tirato ${result.dice}!`;

    if (result.new_position !== undefined) {
      // messaggio che mi dice in quale casella sono andato
      message += ` Sei andato alla casella ${result.new_position}`;

      if (this.isSpecialCell(result.new_position)) {
        const specialType = this.getSpecialCellType(result.new_position);
        message += this.getSpecialCellMessage(specialType, result.new_position);
      }

      if (result.new_position === 63) {
        message = `CONGRATULAZIONI! Hai vinto il gioco!`;
      }
    }

    const alert = await this.alertCtrl.create({
      header: result.new_position === 63 ? 'VITTORIA!' : ' Risultato Dado',
      message: message,
      buttons: ['OK'],
      cssClass: 'custom-alert'
    });
    await alert.present();
  }

  private async showBackPenaltyMessage(cellNumber: number): Promise<void> {
    const specialCell = this.gameState?.game.special_cells?.[cellNumber];
    const value = specialCell?.value || 1;

    const alert = await this.alertCtrl.create({
      header: ' Sei fortunato! ',
      message: ` Mi dispiace rovinarti la partita ma purtroppo devi tornare indietro di ${value} caselle. Non ti preoccupare, alla prossima riesci ad avanzare (forse)! `,
      cssClass: 'penalty-alert penalty-back'
    });

    await alert.present();
    await alert.onDidDismiss();
  }

  private async showSkipPenaltyMessage(cellNumber: number): Promise<void> {
    const alert = await this.alertCtrl.create({
      header: 'Ops! Casella Sfortunata! ',
      message: `Mi dispiace ma sei stato sfortunato! Sei finito su una casella che ti fa saltare un turno. Non te la prendere, capita ai migliori! `,
      cssClass: 'penalty-alert penalty-skip'
    });

    await alert.present();
    await alert.onDidDismiss();
  }

  private getSpecialCellMessage(type: string, cellNumber: number): string {
    const specialCell = this.gameState?.game.special_cells?.[cellNumber];
    if (!specialCell) return '';

    switch (type) {
      case 'back':
        return ` ⬅️ Casella penalità! Vai indietro di ${specialCell.value} caselle.`;
      case 'skip':
        return ` ⏸️ Casella penalità! Salti il prossimo turno.`;
      default:
        return '';
    }
  }

  getGameStatusText(): string {
    if (!this.gameState) return '';

    const playerCount = this.gameState.game.players.length;
    const maxPlayers = this.gameState.game.max_players || 4;

    switch (this.gameState.game.status) {
      case 'waiting':
        if (playerCount === maxPlayers && maxPlayers === 4) {
          return `Partita completa! (${playerCount}/${maxPlayers}) - La partita inizierà presto!`;
        } else {
          return `In attesa di giocatori...`;
        }
      case 'ongoing':
        return 'Partita in corso';
      case 'finished':
        return 'Partita terminata';
      default:
        return this.gameState.game.status;
    }
  }
// metodo per ottenere il testo del turno corrente
  getCurrentPlayerTurn(): string {
    if (!this.gameState) return '';

    if (this.gameState.game.current_turn === this.currentUserId) {
      return ' Il tuo turno!';
    } else {
      const currentPlayer = this.gameState.game.players.find(p => p.user_id === this.gameState!.game.current_turn);
      const playerName = this.getUsernameById(currentPlayer?.user_id || '');
      return `⏳ Turno di ${playerName}`;
    }
  }

  // metodo per ottenere il motivo della fine del gioco  
  getGameFinishReason(): string {
    if (!this.gameState || this.gameState.game.status !== 'finished') {
      return '';
    }

    if (this.gameState.game.winner) {
      const winnerName = this.getUsernameById(this.gameState.game.winner);
      return `${winnerName} ha vinto!`;
    } else {
      // se non c'è vincitore(in caso di errore), determina uno dal giocatore più avanzato
      const humanPlayers = this.gameState.game.players.filter(p => !p.is_cpu);
      if (humanPlayers.length > 0) {
        const furthestPlayer = humanPlayers.reduce((max, player) => 
          player.position > max.position ? player : max
        );
        const winnerName = this.getUsernameById(furthestPlayer.user_id);
        return `${winnerName} ha vinto! (Giocatore più avanzato)`;
      }
      return ' Partita terminata';
    }
  }

  goToLobby() {
    this.router.navigate(['/home']);
  }

  isMyTurn(): boolean {
    return this.gameState?.game.current_turn === this.currentUserId;
  }

  getUsernameById(userId: string | null): string {
    if (!userId) {
      return 'Sconosciuto';
    }
    if (userId.includes('CPU_') || userId.includes('cpu')) {
      return 'CPU';
    }
    if (this.userNames[userId]) {
      return this.userNames[userId];
    }
    
    // se il nome non è ancora caricato, prova a caricarlo
    if (!this.userNames[userId]) {
      console.log(`Username non trovato ${userId}, caricamento in corso...`);
      
      // controlla se questo userId è il creatore della partita(non piu usato nella versione finakle)
      const isCreator = this.gameState?.game.creator === userId;
      const method = isCreator ? 
        this.userNameService.getGameCreatorName(userId) : 
        this.userNameService.getUserName(userId);
        
      method.subscribe({
        next: (name) => {
          console.log(`Lazy loaded username for ${userId}: ${name}`);
          this.userNames[userId] = name;
        },
        error: (error) => {
          console.error(`Error lazy loading username for ${userId}:`, error);
          this.userNames[userId] = `P${userId.substring(0, 3)}`;
        }
      });
      
      // restituisci un fallback breve per evitare pedine trasparenti
      return `P${userId.substring(0, 3)}`;
    }
    
    return 'Caricamento...';
  }

  getGameCreatorName(): string {
    if (!this.gameState?.game.creator) {
      return 'Sconosciuto';
    }
    
    const creatorId = this.gameState.game.creator;
    
    if (creatorId.includes('CPU_') || creatorId.includes('cpu')) {
      return 'CPU';
    }
    
    if (this.userNames[creatorId]) {
      return this.userNames[creatorId];
    }
    
    // usa sempre il metodo per creatori di partita
    this.userNameService.getGameCreatorName(creatorId).subscribe(name => {
      this.userNames[creatorId] = name;
    });
    
    return 'Caricamento...';
  }

  // prime 5 cifre dell'ID partita per visualizzazione
  getShortGameId(): string {
    if (!this.gameId) {
      return '';
    }
    return this.gameId.substring(0, 5).toUpperCase();
  }

  getCellClass(cellNumber: number): string {
    let classes = 'board-cell';

    if (cellNumber === 0) {
      classes += ' start-cell';
    } else if (cellNumber === 63) {
      classes += ' end-cell';
    } else if (this.isSpecialCell(cellNumber)) {
      const specialType = this.getSpecialCellType(cellNumber);
      classes += ' special-cell';

      switch (specialType) {
        case 'back':
          classes += ' special-back';
          break;
        case 'skip':
          classes += ' special-skip';
          break;
        default:
          classes += ' special-unknown';
      }
    } else {
      classes += cellNumber % 2 === 0 ? ' even-cell' : ' odd-cell';
    }

    const playersOnCell = this.getPlayersOnCell(cellNumber);
    if (playersOnCell.length > 0) {
      classes += ' has-players';
    }

    return classes;
  }

  isSpecialCell(cellNumber: number): boolean {
    return this.gameState?.game.special_cells?.[cellNumber] !== undefined;
  }

  getSpecialCellType(cellNumber: number): string {
    return this.gameState?.game.special_cells?.[cellNumber]?.type || '';
  }

  getPlayersOnCell(cellNumber: number): any[] {
    if (!this.gameState) return [];
    const players = this.gameState.game.players.filter(player => player.position === cellNumber);
    
    //  log dei giocatori su questa casella
    if (players.length > 0) {
      console.log(`Casella ${cellNumber} ha ${players.length} giocatori:`, players.map(p => ({
        user_id: p.user_id,
        username: this.getUsernameById(p.user_id),
        is_cpu: p.is_cpu,
        position: p.position
      })));
    }
    
    return players;
  }

  getCellEmoji(cellNumber: number): string {
    if (cellNumber === 0) return '🏁';
    if (cellNumber === 63) return '';

    if (this.isSpecialCell(cellNumber)) {
      const type = this.getSpecialCellType(cellNumber);
      switch (type) {
        case 'back': return '⬅️';
        case 'skip': return '⏸️';
        default: return '⚡';
      }
    }

    const emojis = ['🌸', '🌺', '🌻', '🌷', '🌹', '🍀', '🌿', '🌱'];
    return emojis[cellNumber % emojis.length];
  }

  isCurrentPlayerSkipping(): boolean {
    if (!this.gameState || !this.currentUserId) return false;

    const currentPlayer = this.gameState.game.players.find(p => p.user_id === this.currentUserId);
    return currentPlayer ? currentPlayer.skip_turn : false;
  }

  getPlayerInitial(player: any): string {
    if (player.is_cpu) {
      return 'C';
    }
    
    const username = this.getUsernameById(player.user_id);
    console.log(`Getting initial for player ${player.user_id}, username: ${username}`);
    
    // se il nome non è ancora caricato o è "Caricamento...", usa l'ID come fallback
    if (!username || username === 'Caricamento...' || username === 'Sconosciuto') {
      return player.user_id.substring(0, 1).toUpperCase();
    }
    
    return username.charAt(0).toUpperCase();
  }

  isCpuPlayer(player: any): boolean {
    return player.is_cpu;
  }

  getCpuInitial(): string {
    return 'C';
  }
}