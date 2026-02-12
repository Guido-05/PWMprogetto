import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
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
  IonItem, 
  IonLabel, 
  IonInput, 
  IonButton,
  IonText,
  IonIcon,
  LoadingController,
  AlertController
} from '@ionic/angular/standalone';
import { ApiService, User } from '../../servizi/api.servizio';
import { AutenticazioneServizio } from '../../servizi/autenticazione.servizio';
import { addIcons } from 'ionicons';
import { 
  personOutline, 
  keyOutline, 
  gameControllerOutline, 
  eyeOutline, 
  eyeOffOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    IonContent, 
    IonHeader, 
    IonTitle, 
    IonToolbar, 
    IonCard, 
    IonCardHeader, 
    IonCardTitle, 
    IonCardContent, 
    IonItem, 
    IonLabel, 
    IonInput, 
    IonButton,
    IonText,
    IonIcon
  ]
})
export class LoginPage {
  user: User = {
    username: '',
    password: ''
  };
  
  showPassword = false; 

  constructor(
    private apiService: ApiService,
    private authService: AutenticazioneServizio,
    private router: Router,
    private loadingCtrl: LoadingController,
    private alertCtrl: AlertController
  ) {
    addIcons({ 
      personOutline, 
      keyOutline, 
      gameControllerOutline, 
      eyeOutline, 
      eyeOffOutline 
    });
  }

  // metodo per cambiare la visibilità della password
  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  async login() {
    if (!this.user.username || !this.user.password) {
      const alert = await this.alertCtrl.create({
        header: 'Errore',
        message: 'Inserisci username e password',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Accesso in corso...'
    });
    await loading.present();

    this.apiService.login(this.user).subscribe({
      next: async (response) => {
        await loading.dismiss();
        this.authService.setUser(response.user_id);
        this.router.navigate(['/home']);
      },
      error: async (error) => {
        await loading.dismiss();
        
        //se spunta messaggi di errore dal server li traduco in ita 
        let errorMessage = 'Credenziali non valide';
        if (error.error?.error) {
          if (error.error.error === 'Invalid credentials') {
            errorMessage = 'Credenziali non valide';
          } else {
            errorMessage = error.error.error;
          }
        }
        
        const alert = await this.alertCtrl.create({
          header: 'Errore di accesso',
          message: errorMessage,
          buttons: ['OK']
        });
        await alert.present();
      }
    });
  }

  goToRegister() {
    this.router.navigate(['/registrazione']);
  }
}
