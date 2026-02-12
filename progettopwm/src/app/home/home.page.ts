import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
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
  IonGrid,
  IonRow,
  IonCol,
  LoadingController,
  AlertController,
  IonText
} from '@ionic/angular/standalone';
import { ApiService, CreateGameRequest } from '../servizi/api.servizio';
import { AutenticazioneServizio } from '../servizi/autenticazione.servizio';
import { addIcons } from 'ionicons';
import { 
  logOutOutline,
  gameControllerOutline,
  personOutline,
  gameController,
  peopleOutline,
  logoIonitron
} from 'ionicons/icons';

@Component({
  selector: 'app-home',
  templateUrl: './home.page.html',
  styleUrls: ['./home.page.scss'],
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
    IonGrid,
    IonRow,
    IonCol,
    IonText
  ]
})
export class HomePage implements OnInit {
  currentUserId: string | null = null;
  username: string = '';

  constructor(
    private apiService: ApiService,
    private authService: AutenticazioneServizio,
    private router: Router,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) {
    addIcons({ 
      logOutOutline,
      gameControllerOutline,
      personOutline,
      gameController,
      peopleOutline,
      logoIonitron
    });
  }
// inizializzo l'ID dell'utente corrente e carica il nome utente
  ngOnInit() {
    this.currentUserId = this.authService.getCurrentUser();
    if (!this.currentUserId) {
      this.router.navigate(['/login']);
      return;
    }
    this.loadUsername();
  }

  loadUsername() {
    if (this.currentUserId) {
      this.apiService.getUserById(this.currentUserId).subscribe({
        next: (response) => {
          this.username = response['Username cercato'] || 'Giocatore';
        },
        error: (error) => {
          console.error('Errore nel caricamento username:', error);
          this.username = 'Giocatore';
        }
      });
    }
  }  async createGame() {
    if (!this.currentUserId) return;

    // chiedi al creatore quanti giocatori massimi vuole
    const alert = await this.alertCtrl.create({
      header: 'Configura la tua Partita',
      message: ' Seleziona il numero massimo di giocatori per la partita',
      inputs: [
        {
          name: 'maxPlayers',
          type: 'radio',
          label: '👥 2 Giocatori - Sfida 1vs1',
          value: 2,
          checked: true
        },
        {
          name: 'maxPlayers',
          type: 'radio',
          label: '🤪 3 Giocatori - Rissa', 
          value: 3
        },
        {
          name: 'maxPlayers',
          type: 'radio',
          label: '💥 4 Giocatori - Zuffa pazza!',
          value: 4
        }
      ],
      buttons: [
        {
          text: 'Annulla',
          role: 'cancel',
          cssClass: 'alert-button-cancel'
        },
        {
          text: 'Crea Partita!',
          cssClass: 'alert-button-confirm',
          handler: (data) => {
            this.performCreateGame(data);
          }
        }
      ],
      cssClass: 'custom-alert-game-config'
    });
    await alert.present();
  }

// metodo per creare una partita
  private async performCreateGame(maxPlayers: number) {
    if (!this.currentUserId) return;

    const loading = await this.loadingCtrl.create({
      message: `Creazione partita per ${maxPlayers} giocatori...`,
      spinner: 'dots'
    });
    await loading.present();

    const gameData: CreateGameRequest = {
      user_id: this.currentUserId,
      vs_cpu: false,
      max_players: maxPlayers,
      max_cells: 63,
      num_cells: 5,
      cells: null
    };    this.apiService.createGame(gameData).subscribe({
      next: async (response) => {
        await loading.dismiss();
        
        // salviamo che questo utente è il creatore di questa partita(non piu usata)
        if (this.currentUserId) {
          localStorage.setItem(`game_creator_${response.game_id}`, this.currentUserId);
        }
        
        this.router.navigate(['/gioco', response.game_id]);
      },error: async (error) => {
        await loading.dismiss();        
        const alert = await this.alertCtrl.create({
          header: 'Oops! Problema nella creazione',
          message: `Non siamo riusciti a creare la partita per ${maxPlayers} giocatori. Riprova tra poco!`,
          buttons: [
            {
              text: ' Ok, riproverò',
              cssClass: 'alert-button-cancel'
            }
          ]
        });
        await alert.present();
      }
    });
  }  async createGameVsCPU() {
    if (!this.currentUserId) return;

    // confermiamo la partita vs CPU
    const confirmAlert = await this.alertCtrl.create({
      header: 'Sfida la CPU!',
      message: 'Stai per sfidare un avversario artificiale\n! Fatti valere',
      buttons: [
        {
          text: 'Forse dopo...',
          role: 'cancel',
          cssClass: 'alert-button-cancel'
        },
        {
          text: 'Accetto la sfida!',
          cssClass: 'alert-button-confirm',
          handler: () => {
            this.performCreateGameVsCPU();
          }
        }
      ],
      cssClass: 'custom-alert-cpu-challenge'
    });
    await confirmAlert.present();
  }
// metodo per creare una partita contro la CPU
  private async performCreateGameVsCPU() {
    const loading = await this.loadingCtrl.create({
      message: 'Preparazione sfida vs CPU...',
      spinner: 'dots'
    });
    await loading.present();

    const gameData: CreateGameRequest = {
      user_id: this.currentUserId!,
      vs_cpu: true,
      max_players: 2,
      max_cells: 63,
      num_cells: 5,
      cells: null
    };    this.apiService.createGame(gameData).subscribe({
      next: async (response) => {
        await loading.dismiss();
        
        // salviamo che questo utente è il creatore di questa partita
        if (this.currentUserId) {
          localStorage.setItem(`game_creator_${response.game_id}`, this.currentUserId);
        }
        
        // messaggio di successo 
        const successAlert = await this.alertCtrl.create({
          header: 'Sfida Creata!',
          message: 'La CPU ti sta aspettando... Che la sfida abbia inizio!',
          buttons: [
            {
              text: 'Iniziamo!',
              handler: () => {
                this.router.navigate(['/gioco', response.game_id]);
              }
            }
          ],
          cssClass: 'custom-alert-success'
        });
        await successAlert.present();
      }, //se dovesse succedere(cioe mai)
      error: async (error) => {
        await loading.dismiss();
        const alert = await this.alertCtrl.create({
          header: ' Ops! Qualcosa è andato storto',
          message: ' La CPU non è disponibile al momento. Riprova più tardi!',
          buttons: [
            {
              text: ' Ok, va bene',
              cssClass: 'alert-button-cancel'
            }
          ]
        });
        await alert.present();
      }
    });
  }

  // metodo per unirsi alla partita
  joinGame() {
    this.router.navigate(['/unisciti-partita']);
  }  
  
  
  async logout() {
    const alert = await this.alertCtrl.create({
      header: ' Ci mancherai!',
      message: 'Sei sicuro di voler lasciare il Gioco dell\'Oca?\n Per favore rimani!',
      buttons: [
        {
          text: 'Resto qui!',
          role: 'cancel',
          cssClass: 'alert-button-confirm'
        },
        {
          text: 'Devo andare...',
          cssClass: 'alert-button-cancel',
          handler: () => {
            this.authService.logout();
            this.router.navigate(['/login']);
          }
        }
      ],
      cssClass: 'custom-alert-logout'
    });
    await alert.present();
  }
}
