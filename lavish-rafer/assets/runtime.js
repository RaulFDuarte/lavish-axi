// Coleta as respostas da página (alternativas, comentários por pergunta e comentário geral) e as
// envia ao agente numa mensagem só, direto, sem passar pelo "Send to Agent" do painel.
(() => {
  const button = document.getElementById("lr-enviar");
  const status = document.getElementById("lr-status");
  if (!button) return;

  function collect() {
    const answers = [];
    for (const question of document.querySelectorAll("[data-lavish-question]")) {
      const id = question.getAttribute("data-lavish-question");
      const title =
        question
          .querySelector("legend")
          ?.textContent.replace(/\s*\(várias\)$/, "")
          .trim() || id;
      const chosen = [...question.querySelectorAll("input:checked")].map((input) => input.value);
      const comment = question.querySelector("textarea")?.value.trim() || "";
      if (chosen.length || comment) answers.push({ id, pergunta: title, escolha: chosen, comentario: comment });
    }
    const general = document.querySelector('textarea[name="comentario-geral"]')?.value.trim() || "";
    return { answers, general };
  }

  function toText({ answers, general }) {
    const lines = answers.map((a) => {
      const choice = a.escolha.length ? a.escolha.join(", ") : "(sem escolha)";
      return `- ${a.pergunta} [${a.id}]: ${choice}${a.comentario ? `\n  Comentário: ${a.comentario}` : ""}`;
    });
    if (general) lines.push(`Comentário geral: ${general}`);
    return lines.join("\n");
  }

  function refresh() {
    const data = collect();
    const empty = !data.answers.length && !data.general;
    button.disabled = empty;
    if (!empty) {
      status.classList.remove("is-ok");
      status.textContent = `${data.answers.length} resposta(s)${data.general ? " + comentário geral" : ""} prontas para enviar.`;
    }
  }

  async function send() {
    const data = collect();
    if (!data.answers.length && !data.general) return;
    const text = toText(data);
    if (window.lavish?.queuePrompt) {
      window.lavish.queuePrompt(`Respostas da página:\n${text}`, {
        tag: "respostas",
        text: "Respostas da página",
        queueKey: "lavish-rafer-respostas",
        element: document.getElementById("envio"),
        data: { respostas: data.answers, comentario_geral: data.general },
      });
      await window.lavish.sendQueuedPrompts?.();
      status.textContent = "Enviado ao agente. O painel mostra 👀 quando ele ler.";
    } else {
      await navigator.clipboard?.writeText(text).catch(() => {});
      status.textContent = "Fora do Lavish: respostas copiadas. Cole no chat do agente.";
    }
    status.classList.add("is-ok");
    button.disabled = true;
  }

  document.addEventListener("input", refresh);
  document.addEventListener("change", refresh);
  button.addEventListener("click", send);
  document.addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      void send();
    }
  });
})();
