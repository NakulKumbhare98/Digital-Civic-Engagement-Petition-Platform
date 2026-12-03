
import { Component, inject, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { finalize } from 'rxjs';
import { AuthService } from '../../services/auth.service';
import { ApiError } from '../../models/api.models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnDestroy {
  private readonly formBuilder = inject(FormBuilder);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly auth = inject(AuthService);

  private toastTimeout: ReturnType<typeof setTimeout> | undefined;

  readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  loading = false;
  toastMessage = '';
  fieldErrors: Record<string, string> = {};

  submit(): void {
    this.toastMessage = '';
    this.fieldErrors = {};

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.cdr.markForCheck();

    const { email, password } = this.form.getRawValue();

    this.auth.login(email, password)
      .pipe(
        finalize(() => {
          this.loading = false;
          this.cdr.markForCheck();
        })
      )
      .subscribe({
        next: () => {
          this.router.navigate(['/dashboard']);
        },

        error: (error: HttpErrorResponse) => {
          console.error('LOGIN ERROR:', error);

          this.showError(error);
        },
      });
  }

  private showError(error: HttpErrorResponse): void {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }

    this.loading = false;

    if (error.status === 401) {
      this.toastMessage =
        'Incorrect email or password. Please try again.';
    } else if (error.status === 0) {
      this.toastMessage =
        'Unable to connect to the server. Please try again.';
    } else {
      this.toastMessage =
        'Something went wrong. Please try again later.';
    }

    const apiError = error.error as ApiError | null;

    for (const item of apiError?.errors ?? []) {
      if (item.field) {
        this.fieldErrors[item.field] = item.message;
      }
    }

    this.cdr.markForCheck();

    this.toastTimeout = setTimeout(() => {
      this.toastMessage = '';
      this.cdr.markForCheck();
    }, 5000);
  }

  ngOnDestroy(): void {
    if (this.toastTimeout) {
      clearTimeout(this.toastTimeout);
    }
  }
}
