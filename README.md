# Golferias (ferias2027.app)

Site estático no GitHub Pages (cada push para `master` publica). Marcações no Firebase.

| Ficheiro | Para quê |
|---|---|
| `index.html`, `assets/site.js` | Site público |
| `admin/`, `assets/admin.js` | Gestão de marcações (`/admin/`) |
| `assets/comum.js` | Calendário e estados |
| `assets/firebase.js` | Configuração do projeto e leitura pública das datas |
| `firestore.rules` | Quem pode ler e escrever |
| `assets/fontes/` | Letra Cormorant Garamond (licença SIL OFL) |

## Firebase (projeto golferias-ef304)

- **Authentication**: fornecedor Google ativo; domínios autorizados `ferias2027.app` e `localhost`.
- **Firestore → Regras**: colar `firestore.rules` com os emails autorizados e publicar.
- Para dar ou retirar acesso, mudar a lista de emails nas regras.

## Testar no computador

`python -m http.server` e abrir `http://localhost:8000`.
O admin aberto localmente grava na base de dados real.
