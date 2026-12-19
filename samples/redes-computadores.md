<!-- page: 1 -->
# Guia de Estudo: Redes de Computadores

O Modelo OSI (Open Systems Interconnection), padronizado pela ISO, divide a comunicação em redes de computadores em sete camadas lógicas: Física, Enlace de Dados, Rede, Transporte, Sessão, Apresentação e Aplicação. Essa separação modular facilita a interoperabilidade entre fabricantes e o diagnóstico isolado de falhas.

A Camada Física (Camada 1) trata da transmissão bruta de bits pelo meio físico, como cabos de par trançado UTP, fibra óptica monomodo e ondas de rádio Wi-Fi. Já a Camada de Enlace de Dados (Camada 2) organiza os bits em quadros (frames), utiliza endereços MAC de 48 bits e realiza detecção de erros por meio de códigos como o CRC (Cyclic Redundancy Check).

<!-- page: 2 -->
## Camada de Rede e Endereçamento IP

A Camada de Rede (Camada 3) é responsável pelo endereçamento lógico e pelo roteamento de pacotes entre redes distintas. O protocolo IPv4 utiliza endereços de 32 bits divididos em quatro octetos decimais, enquanto o IPv6 expande o espaço para 128 bits representados em notação hexadecimal, resolvendo o esgotamento de endereços públicos.

A notação CIDR (Classless Inter-Domain Routing), como 192.168.10.0/24, indica quantos bits compõem o prefixo de rede. Em uma sub-rede /24, restam 8 bits para hosts, resultando em 256 endereços totais e 254 endereços utilizáveis após descontar o endereço de rede e o endereço de broadcast.

O protocolo ARP (Address Resolution Protocol) traduz um endereço IPv4 conhecido em um endereço físico MAC dentro da mesma rede local (LAN), utilizando requisições em broadcast e respostas em unicast armazenadas em cache temporário.

<!-- page: 3 -->
## Camada de Transporte: TCP e UDP

O protocolo TCP (Transmission Control Protocol) é orientado à conexão e garante entrega confiável, ordenada e sem duplicatas. Antes de trocar dados, cliente e servidor executam o aperto de mão em três vias (three-way handshake) composto pelas flags SYN, SYN-ACK e ACK.

O controle de congestionamento no TCP ajusta dinamicamente a janela de congestionamento (cwnd) por meio de algoritmos como Slow Start e Congestion Avoidance. Quando ocorre perda de pacotes, o protocolo reduz a taxa de envio para evitar o colapso da rede.

Por outro lado, o protocolo UDP (User Datagram Protocol) é não orientado à conexão, não realiza retransmissão automática e possui cabeçalho reduzido de apenas 8 bytes. Por sua baixa latência, o UDP é amplamente adotado em chamadas VoIP, streaming ao vivo, jogos online e consultas DNS padrão.

<!-- page: 4 -->
## Protocolos de Aplicação: DNS e HTTP

O DNS (Domain Name System) funciona como um banco de dados hierárquico e distribuído que traduz nomes de domínio legíveis, como exemplo.edu.br, em endereços IP. Os principais tipos de registros DNS incluem A (mapeamento para IPv4), AAAA (mapeamento para IPv6), CNAME (apelido canônico) e MX (servidores de correio eletrônico).

O HTTP (Hypertext Transfer Protocol) opera no modelo cliente-servidor com métodos semânticos como GET, POST, PUT e DELETE. Os códigos de status são agrupados em cinco classes: 2xx indica sucesso (como 200 OK), 3xx indica redirecionamento, 4xx indica erro do cliente (como 404 Not Found) e 5xx indica erro interno do servidor.

O HTTPS acrescenta uma camada de criptografia TLS (Transport Layer Security) sobre o HTTP, garantindo confidencialidade, integridade dos dados em trânsito e autenticidade do servidor por meio de certificados digitais X.509 emitidos por Autoridades Certificadoras.

<!-- page: 5 -->
## Roteamento e Comutação

Switches de camada 2 encaminham quadros consultando sua tabela de endereços MAC (CAM table), isolando domínios de colisão por porta, mas mantendo um único domínio de broadcast, a menos que sejam configuradas VLANs (Virtual Local Area Networks) conforme o padrão IEEE 802.1Q.

Roteadores operam na camada 3 e tomam decisões de encaminhamento com base na tabela de roteamento usando a regra do prefixo mais longo (longest prefix match). Protocolos de roteamento dinâmico internos (IGP) incluem o OSPF, baseado no algoritmo de Dijkstra (estado de enlace), e o RIP, baseado em vetor de distância com limite de 15 saltos.

Para interconexão entre Sistemas Autônomos (AS) na Internet global, utiliza-se o protocolo BGP (Border Gateway Protocol), um protocolo de vetor de caminho (path vector) que permite aplicar políticas comerciais e técnicas de tráfego.

<!-- page: 6 -->
## Segurança em Redes de Computadores

Um firewall de inspeção de estado (stateful firewall) monitora as conexões ativas na rede e filtra pacotes não apenas por endereço IP e porta, mas também pelo estado da sessão TCP, bloqueando tráfego não solicitado vindo de redes externas.

Redes Privadas Virtuais (VPNs) criam túneis criptografados sobre redes públicas inseguras. Protocolos modernos como WireGuard e IPsec protegem o tráfego corporativo e acadêmico contra interceptação (sniffing) e ataques de intermediário (Man-in-the-Middle).

Ataques de negação de serviço distribuído (DDoS) buscam esgotar recursos de largura de banda, memória ou tabela de conexões de um alvo usando botnets. As defesas incluem limitação de taxa (rate limiting), filtragem anycast, SYN cookies e mitigação em borda.
