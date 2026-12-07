// Navegador: baixa o arquivo (Downloads no Windows, app Arquivos no iPhone) e lê um arquivo escolhido.
export async function baixarTexto(nome: string, conteudo: string) {
  const blob = new Blob([conteudo], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function escolherTexto(): Promise<string | null> {
  return new Promise((ok, falha) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.onchange = () => {
      const f = input.files?.[0];
      if (!f) return ok(null);
      f.text().then(ok, falha);
    };
    input.click();
  });
}

export function recarregarApp() {
  window.location.reload();
}
