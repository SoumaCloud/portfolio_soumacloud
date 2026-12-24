// Each strength has one piece of proof the reader can open.
export const strengths = [
  { name: 'Backends that run on events', text: 'Kafka pipelines in Java and Spring Boot, services in Go and Rust, and SQL that is tested against a real database.',
    tools: 'Java, Spring Boot, Go, Rust, Python, Node.js, Kafka, RabbitMQ, PostgreSQL, Redis',
    proof: ['the ingestion pipeline in Avents', 'https://github.com/froth-labs/Avents/pull/8'] },
  { name: 'Getting it to production', text: 'Containers, clusters and the pipeline between a commit and a running pod, described as code.',
    tools: 'Docker, Kubernetes, Terraform, AWS EKS, S3, Lambda, Jenkins, GitHub Actions',
    proof: ['Terraform for EKS, ECR and S3', 'https://github.com/froth-labs/Avents/pull/19'] },
  { name: 'Knowing when it breaks', text: 'Metrics that tell the truth. In OneBusAway, a failed scrape used to look healthy to Prometheus. Now it shows up as an error.',
    tools: 'Prometheus, Grafana, SLO alerts, runbooks, CloudWatch',
    proof: ['the fix in OneBusAway Watchdog', 'https://github.com/OneBusAway/watchdog/pull/282'] },
  { name: 'Infrastructure for AI', text: 'Inference routing, notebooks, pipelines, and memory that several agents can share without overwriting each other.',
    tools: 'Kubeflow, Volcano Kthena, Amazon Bedrock, RAG, GraphRAG, Neo4j',
    proof: ['a rollout fix in Kthena', 'https://github.com/volcano-sh/kthena/pull/2184'] }
]

export default () => `
<section id="strengths" class="section strengths" aria-labelledby="strengths-title">
  <div class="wrap">
    <div class="strengths-head">
      <h1 class="page-title" id="strengths-title">What I am good at</h1>
      <p class="lede">I study computer science (cyber physical systems) at VIT Chennai, where my CGPA is 8.71. Most of this I learned by shipping it.</p>
      <a class="glass button" href="/Soumadip-Patra-Resume.pdf" target="_blank">Open my résumé (PDF)</a>
    </div>
    <ul class="strengths-list">
      ${strengths.map(s => `<li>
        <h3>${s.name}</h3>
        <p>${s.text}</p>
        <p class="tools">${s.tools}</p>
        <p class="proof">See <a href="${s.proof[1]}">${s.proof[0]}</a></p>
      </li>`).join('')}
    </ul>
  </div>
</section>`
