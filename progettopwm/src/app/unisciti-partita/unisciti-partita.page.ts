import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import {   IonContent, 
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
  IonBackButton,
  IonBadge,
  LoadingController,
  AlertController,
  IonRefresher,
  IonRefresherContent
} from '@ionic/angular/standalone';
import { ApiService, Game } from '../servizi/api.servizio';
import { AutenticazioneServizio } from '../servizi/autenticazione.servizio';
import { addIcons } from 'ionicons';
import { 
  peopleOutline, 
  refreshOutline,
  gameControllerOutline
} from 'ionicons/icons';

@Component({
  selector: 'app-unisciti-partita',
  templateUrl: './unisciti-partita.page.html',
  styleUrls: ['./unisciti-partita.page.scss'],
  standalone: true,
  imports: [    CommonModule,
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
    IonBackButton,
    IonBadge,
    IonRefresher,
    IonRefresherContent
  ]
})
export class UniscitiPartitaPage implements OnInit {
  availableGames: Game[] = [];
  currentUserId: string | null = null;
  loading = false;

  constructor(
    private apiService: ApiService,
    private authService: AutenticazioneServizio,
    private router: Router,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) {
    addIcons({ 
      peopleOutline, 
      refreshOutline,
      gameControllerOutline
    });
  }

  ngOnInit() {
    this.currentUserId = this.authService.getCurrentUser();
    if (!this.currentUserId) {
      this.router.navigate(['/login']);
      return;
    }
    this.loadAvailableGames();
  }
  async loadAvailableGames() {
    if (!this.currentUserId) return;

    this.loading = true;
      // L'API lista_games  mostra tutte le partite disponibili non solo quelle dell'utente
    this.apiService.getAvailableGames(this.currentUserId).subscribe({      next: (response) => {
        // filtriamo le partite per mostrare solo quelle in attesa e dove l'utente non è già presente
        let filteredGames = response.available_games.filter(game => 
          game.status === 'waiting' && 
          game.creator !== this.currentUserId &&
          game.current_players < game.max_players  // filtro partite piene
        );
        
        //  l'ordine originale dal server (ordine di inserimento nel database)
        // il server restituisce le partite nell'ordine di creazione
        this.availableGames = filteredGames;
        
        this.loading = false;
      },
      error: async (error) => {
        this.loading = false;
        console.error('Errore nel caricamento partite:', error);
        
        if (error.status === 404) {
          this.availableGames = [];
        } else {
          const alert = await this.alertCtrl.create({
            header: 'Errore',
            message: 'Impossibile caricare le partite disponibili',
            buttons: ['OK']
          });
          await alert.present();
        }
      }
    });
  }

  async joinGame(gameId: string) {
    if (!this.currentUserId) return;

    const loading = await this.loadingCtrl.create({
      message: 'Unione alla partita...'
    });
    await loading.present();

    // invio sia user_id che game_id per unirsi alla partita specifica 
    this.apiService.joinGame(this.currentUserId, gameId).subscribe({
      next: async (response) => {
        await loading.dismiss();
        this.router.navigate(['/gioco', gameId]);
      },
      error: async (error) => {
        await loading.dismiss();
        
        // traduce i messaggi di errore dal server
        let errorMessage = 'Impossibile unirsi alla partita';
        if (error.error?.error) {
          if (error.error.error === 'Game not found') {
            errorMessage = 'Partita non trovata';
          } else if (error.error.error === 'Game is full') {
            errorMessage = 'La partita è piena';
          } else if (error.error.error === 'Game already started') {
            errorMessage = 'La partita è già iniziata';
          } else {
            errorMessage = error.error.error;
          }
        }
        
        const alert = await this.alertCtrl.create({
          header: 'Errore',
          message: errorMessage,
          buttons: ['OK']
        });
        await alert.present();
      }
    });
  }

  async doRefresh(event: any) {
    await this.loadAvailableGames();
    event.target.complete();
  }

  goBack() {
    this.router.navigate(['/home']);
  }

  // ottiene le prime 5 cifre dell'ID partita per visualizzazione
  getShortGameId(gameId: string): string {
    return gameId.substring(0, 5).toUpperCase();
  }

  // genera icone casuali per identificare anche le partite(oltre ad avere quelle informazioni)
  getGameEmoji(gameId: string): string {
    const icons = [ '🎮', '🎪', '🎭', '🦆', '⭐', '💫', '🔥', '⚡', '🦢', '🐓', '🌼'];
    const index = gameId.charCodeAt(0) % icons.length;
    return icons[index];
  }

  // descrizione del livello di occupazione della partita
  getOccupancyDescription(currentPlayers: number, maxPlayers: number): string {
    const percentage = (currentPlayers / maxPlayers) * 100;
    
    if (percentage < 25) return 'Quasi vuota';
    if (percentage < 50) return 'Pochi giocatori';
    if (percentage < 75) return 'In crescita';
    if (percentage < 100) return 'Quasi piena';
    return 'Piena';
  }

  // colore del badge in base all'occupazione
  getOccupancyColor(currentPlayers: number, maxPlayers: number): string {
    const percentage = (currentPlayers / maxPlayers) * 100;
    
    if (percentage < 25) return 'success';
    if (percentage < 50) return 'primary';
    if (percentage < 75) return 'warning';
    return 'danger';
  }

  // determina se una partita è accessibile (solo la prima in ordine di creazione)
  isGameAccessible(gameId: string): boolean {
    if (this.availableGames.length === 0) return false;
    return this.availableGames[0].game_id === gameId;
  }

  // messaggio di stato per una partita non accessibile
  getGameStatusMessage(gameId: string): string {
    const gameIndex = this.availableGames.findIndex(g => g.game_id === gameId);
    if (gameIndex === 0) return 'Disponibile ora';
    if (gameIndex > 0) return `In coda (posizione ${gameIndex + 1})`;
    return 'Non disponibile';
  }

  // colore del badge per lo stato della partita
  getGameStatusColor(gameId: string): string {
    if (this.isGameAccessible(gameId)) return 'success';
    return 'medium';
  }
}