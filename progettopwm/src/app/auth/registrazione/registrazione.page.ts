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
  IonBackButton,
  IonButtons,
  LoadingController,
  AlertController
} from '@ionic/angular/standalone';
import { ApiService, User } from '../../servizi/api.servizio';
import { addIcons } from 'ionicons';
import { 
  personOutline, 
  keyOutline, 
  gameControllerOutline, 
  eyeOutline, 
  eyeOffOutline 
} from 'ionicons/icons';

@Component({
  selector: 'app-registrazione',
  templateUrl: './registrazione.page.html',
  styleUrls: ['./registrazione.page.scss'],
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
    IonIcon,
    IonBackButton,
    IonButtons
  ]
})
export class RegistrazionePage {
  user: User = {
    username: '',
    password: ''
  };
  confirmPassword = '';
  
  showPassword = false; 
  showConfirmPassword = false; 

  constructor(
    private apiService: ApiService,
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
// metodo per cambiare la visibilità della conferma password
  toggleConfirmPasswordVisibility() {
    this.showConfirmPassword = !this.showConfirmPassword;
  }

  async register() {
    if (!this.user.username || !this.user.password || !this.confirmPassword) {
      const alert = await this.alertCtrl.create({
        header: 'Errore',
        message: 'Compila tutti i campi',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    if (this.user.password !== this.confirmPassword) {
      const alert = await this.alertCtrl.create({
        header: 'Errore',
        message: 'Le password non corrispondono',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }    if (this.user.password.length < 4) {
      const alert = await this.alertCtrl.create({
        header: 'Errore',
        message: 'La password deve essere di almeno 4 caratteri',
        buttons: ['OK']
      });
      await alert.present();
      return;
    }

    const loading = await this.loadingCtrl.create({
      message: 'Registrazione in corso...'
    });
    await loading.present();

    this.apiService.register(this.user).subscribe({
      next: async (response) => {
        await loading.dismiss();
        const alert = await this.alertCtrl.create({
          header: 'Successo',
          message: 'Registrazione completata! Ora puoi effettuare il login.',
          buttons: [
            {
              text: 'OK',
              handler: () => {
                this.router.navigate(['/login']);
              }
            }
          ]
        });
        await alert.present();
      },
      error: async (error) => {
        await loading.dismiss();
        
        //se spunta messaggi di errore dal server li traduco in ita
        let errorMessage = 'Errore durante la registrazione';
        if (error.error?.error) {
          if (error.error.error === 'Invalid credentials') {
            errorMessage = 'Credenziali non valide';
          } else if (error.error.error === 'Username already exists') {
            errorMessage = 'Nome utente già esistente';
          } else {
            errorMessage = error.error.error;
          }
        }
        
        const alert = await this.alertCtrl.create({
          header: 'Errore di registrazione',
          message: errorMessage,
          buttons: ['OK']
        });
        await alert.present();
      }
    });
  }

  goToLogin() {
    this.router.navigate(['/login']);
  }
}
