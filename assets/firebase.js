// Projeto Firebase. Estes valores podem ser públicos: quem protege os dados
// são as regras do Firestore (ver firestore.rules).
export const firebaseConfig = {
  apiKey: 'AIzaSyAhLBr6nsBGl4qDduRyIpbDS3cggZJaHh8',
  authDomain: 'golferias-ef304.firebaseapp.com',
  projectId: 'golferias-ef304',
  storageBucket: 'golferias-ef304.firebasestorage.app',
  messagingSenderId: '316200149998',
  appId: '1:316200149998:web:a73c812ceba472b0cb24ff',
};

// Duas coleções: "ocupacao" (datas e estado, pública) e "detalhes" (só o admin).

// Leitura pública das datas pela API REST, sem carregar o SDK no site dos clientes.
export async function lerOcupacao() {
  const { projectId, apiKey } = firebaseConfig;
  const base = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/ocupacao`;
  const marcacoes = [];
  let pagina = '';
  do {
    const resposta = await fetch(`${base}?pageSize=300&key=${apiKey}${pagina}`, { cache: 'no-store' });
    if (!resposta.ok) throw new Error(resposta.status);
    const { documents = [], nextPageToken } = await resposta.json();
    for (const { name, fields } of documents) {
      marcacoes.push({
        id: name.split('/').pop(),
        entrada: fields.entrada.stringValue,
        saida: fields.saida.stringValue,
        estado: fields.estado.stringValue,
      });
    }
    pagina = nextPageToken ? `&pageToken=${nextPageToken}` : '';
  } while (pagina);
  return marcacoes;
}
