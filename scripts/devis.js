// scripts/devis.js

// Configuração dos preços base (em euros)
const PRICES = {
    immeuble: {
        basePrice: 2.5, // por m²
        frequency: {
            quotidien: 1,
            hebdomadaire: 0.8,
            mensuel: 0.6
        },
        services: {
            vitrerie: 150,
            sols: 200,
            sanitaires: 100,
            desinfection: 180
        }
    },
    bureau: {
        basePrice: 3, // por m²
        frequency: {
            quotidien: 1,
            hebdomadaire: 0.85,
            mensuel: 0.7
        },
        services: {
            vitrerie: 200,
            sols: 250,
            sanitaires: 150,
            desinfection: 200
        }
    }
};

document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('devisForm');
    const steps = document.querySelectorAll('.form-step');
    const modal = document.getElementById('resultModal');
    const progressSteps = document.querySelectorAll('.progress-step');
    const progressLine = document.getElementById('progressLine');
    let currentStepIndex = 0;

    // Atualizar progress indicator
    function updateProgress(stepIndex) {
        progressSteps.forEach((step, index) => {
            const stepNum = step.getAttribute('data-step');

            if (index < stepIndex) {
                step.classList.add('completed');
                step.classList.remove('active');
            } else if (index === stepIndex) {
                step.classList.add('active');
                step.classList.remove('completed');
            } else {
                step.classList.remove('active', 'completed');
            }
        });

        // Atualizar linha de progresso
        const progressPercent = (stepIndex / (progressSteps.length - 1)) * 100;
        progressLine.style.width = progressPercent + '%';
    }

    // Navegação entre etapas
    document.querySelectorAll('.next-step').forEach(button => {
        button.addEventListener('click', function() {
            const currentStep = this.closest('.form-step');
            if (validateStep(currentStep)) {
                currentStep.classList.remove('active');
                const nextStep = currentStep.nextElementSibling;
                nextStep.classList.add('active');
                currentStepIndex++;
                updateProgress(currentStepIndex);

                // Scroll suave para o topo do formulário
                currentStep.parentElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
        });
    });

    document.querySelectorAll('.prev-step').forEach(button => {
        button.addEventListener('click', function() {
            const currentStep = this.closest('.form-step');
            currentStep.classList.remove('active');
            const prevStep = currentStep.previousElementSibling;
            prevStep.classList.add('active');
            currentStepIndex--;
            updateProgress(currentStepIndex);

            // Scroll suave para o topo do formulário
            currentStep.parentElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    });

    // Validação do formulário
    function validateStep(step) {
        const inputs = step.querySelectorAll('input[required], select[required]');
        let valid = true;

        inputs.forEach(input => {
            // Verificar se é radio button
            if (input.type === 'radio') {
                const radioGroup = step.querySelectorAll(`input[name="${input.name}"]`);
                const isChecked = Array.from(radioGroup).some(radio => radio.checked);
                if (!isChecked) {
                    valid = false;
                    radioGroup.forEach(radio => {
                        const label = radio.closest('.service-option');
                        if (label) label.classList.add('error');
                    });
                } else {
                    radioGroup.forEach(radio => {
                        const label = radio.closest('.service-option');
                        if (label) label.classList.remove('error');
                    });
                }
            } else {
                // Validação para outros inputs
                if (!input.value || input.value.trim() === '') {
                    valid = false;
                    input.classList.add('error');
                    // Adicionar mensagem de erro se não existir
                    if (!input.nextElementSibling || !input.nextElementSibling.classList.contains('field-error')) {
                        const errorMsg = document.createElement('span');
                        errorMsg.className = 'field-error show';
                        errorMsg.textContent = 'Ce champ est obligatoire';
                        input.parentNode.appendChild(errorMsg);
                    }
                } else {
                    input.classList.remove('error');
                    input.classList.add('success');
                    // Remover mensagem de erro
                    const errorMsg = input.parentNode.querySelector('.field-error');
                    if (errorMsg) errorMsg.remove();
                }
            }
        });

        if (!valid) {
            showToast('Veuillez remplir tous les champs obligatoires', 'error');
        }

        return valid;
    }

    // Adicionar validação em tempo real
    form.querySelectorAll('input, select, textarea').forEach(input => {
        input.addEventListener('blur', function() {
            if (this.hasAttribute('required')) {
                if (!this.value || this.value.trim() === '') {
                    this.classList.add('error');
                    this.classList.remove('success');
                } else {
                    this.classList.remove('error');
                    this.classList.add('success');
                    // Remover mensagem de erro
                    const errorMsg = this.parentNode.querySelector('.field-error');
                    if (errorMsg) errorMsg.remove();
                }
            }
        });

        input.addEventListener('input', function() {
            if (this.classList.contains('error') && this.value && this.value.trim() !== '') {
                this.classList.remove('error');
                this.classList.add('success');
                // Remover mensagem de erro
                const errorMsg = this.parentNode.querySelector('.field-error');
                if (errorMsg) errorMsg.remove();
            }
        });
    });

    // Cálculo do orçamento
    function calculateEstimate(formData) {
        const serviceType = formData.get('serviceType');
        const surface = parseFloat(formData.get('surface'));
        const frequency = formData.get('frequency');
        const etages = parseInt(formData.get('etages'));
        
        let total = 0;
        
        // Cálculo base por m²
        const basePrice = PRICES[serviceType].basePrice * surface;
        
        // Multiplicador de frequência
        const frequencyMultiplier = PRICES[serviceType].frequency[frequency];
        
        // Adicional por andar (5% por andar adicional)
        const etageMultiplier = 1 + ((etages - 1) * 0.05);
        
        // Serviços adicionais
        const selectedServices = formData.getAll('services[]');
        const servicesTotal = selectedServices.reduce((acc, service) => {
            return acc + PRICES[serviceType].services[service];
        }, 0);
        
        // Cálculo total
        total = (basePrice * frequencyMultiplier * etageMultiplier) + servicesTotal;
        
        // Adiciona margem de variação (±15%)
        const minTotal = total * 0.85;
        const maxTotal = total * 1.15;
        
        return {
            min: Math.round(minTotal),
            max: Math.round(maxTotal)
        };
    }

    // Sistema de Notificações Toast
    function showToast(message, type = 'info', title = '') {
        // Criar container se não existir
        let toastContainer = document.querySelector('.toast-container');
        if (!toastContainer) {
            toastContainer = document.createElement('div');
            toastContainer.className = 'toast-container';
            document.body.appendChild(toastContainer);
        }

        // Ícones por tipo
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-exclamation-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };

        // Títulos padrão
        const defaultTitles = {
            success: 'Succès',
            error: 'Erreur',
            warning: 'Attention',
            info: 'Information'
        };

        const toastTitle = title || defaultTitles[type];
        const icon = icons[type] || icons.info;

        // Criar toast
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <i class="fas ${icon} toast-icon"></i>
            <div class="toast-content">
                <div class="toast-title">${toastTitle}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" aria-label="Fermer">&times;</button>
        `;

        toastContainer.appendChild(toast);

        // Animar entrada
        setTimeout(() => toast.classList.add('show'), 10);

        // Fechar ao clicar no botão
        toast.querySelector('.toast-close').addEventListener('click', () => {
            removeToast(toast);
        });

        // Auto remover após 5 segundos
        setTimeout(() => removeToast(toast), 5000);
    }

    function removeToast(toast) {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }

    // Envio do formulário
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        if (!validateStep(document.querySelector('.form-step.active'))) {
            return;
        }

        const formData = new FormData(this);
        const estimate = calculateEstimate(formData);

        // Preparar dados para o EmailJS
        const templateParams = {
            name: formData.get('name'),
            email: formData.get('email'),
            phone: formData.get('phone'),
            address: formData.get('address'),
            serviceType: formData.get('serviceType'),
            surface: formData.get('surface'),
            frequency: formData.get('frequency'),
            etages: formData.get('etages'),
            services: formData.getAll('services[]').join(', '),
            estimateMin: estimate.min,
            estimateMax: estimate.max
        };

        try {
            // Desabilitar botão durante o envio
            const submitBtn = this.querySelector('.submit-devis');
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Envoi en cours...';

            // Enviar email usando EmailJS
            await emailjs.send(
                'service_0ey1awo', // Substitua pelo seu Service ID do EmailJS
                '__ejs-test-mail-service__', // Substitua pelo seu Template ID do EmailJS
                templateParams
            );

            // Mostrar sucesso
            modal.style.display = 'block';
            form.reset();
            document.querySelector('.form-step.active').classList.remove('active');
            document.querySelector('.form-step').classList.add('active');

        } catch (error) {
            console.error('EmailJS Error:', error);
            showToast('Une erreur est survenue. Veuillez réessayer.', 'error');
        } finally {
            // Restaurar botão
            const submitBtn = this.querySelector('.submit-devis');
            submitBtn.disabled = false;
            submitBtn.innerHTML = '<span>Obtenir le devis</span><i class="fas fa-calculator"></i>';
        }
    });

    // Inicializar progress indicator
    updateProgress(0);

    // Fechar modal
    document.querySelector('.close').addEventListener('click', () => {
        modal.style.display = 'none';
    });

    document.querySelector('.modal-close').addEventListener('click', () => {
        modal.style.display = 'none';
    });

    window.addEventListener('click', (e) => {
        if (e.target == modal) {
            modal.style.display = 'none';
        }
    });
});
