# Identidade e acesso

Este contexto controla quem pode entrar no Finance Manager e quais áreas cada conta pode acessar.

## Linguagem

<!-- O modelo do glossário usa negrito para os termos. -->
<!-- markdownlint-disable MD036 -->

**Conta**

Identidade de uma pessoa no Finance Manager. Reúne nome, **Nome de usuário**, **E-mail de contato**, senha e **Perfil de acesso**.

**Nome de usuário**

Identificador único associado à **Conta** no momento da criação e usado para entrar no Finance Manager.
_Evitar_ nome, nome de exibição.

**E-mail de contato**

Endereço de e-mail associado a uma única **Conta** e informado pelo **Administrador** no cadastro.

**Perfil de acesso**

Classificação da **Conta** que determina quais áreas e operações estão disponíveis. Os perfis atuais são **Administrador** e **Usuário**.

**Administrador**

Perfil que permite criar contas de **Usuário** e redefinir suas senhas. O acesso ao **Sistema financeiro** é reservado ao perfil **Usuário**.

**Usuário**

Perfil que permite acessar o **Sistema financeiro** compartilhado.

**Senha temporária**

Senha gerada pelo sistema ao criar uma **Conta** ou redefinir sua senha, válida por até 24 horas. A pessoa deve substituí-la por uma senha própria antes de acessar a área correspondente ao seu **Perfil de acesso**.

**Redefinição de senha**

Operação em que o **Administrador** substitui a senha de uma conta de **Usuário** por uma nova **Senha temporária** e encerra as sessões anteriores da conta.

**Troca de senha**

Operação em que a pessoa responsável pela **Conta** define uma senha própria. É obrigatória após a emissão de uma **Senha temporária** e pode ser feita por iniciativa da pessoa após o primeiro acesso.

**Segundo fator**

Verificação adicional à senha para acessar uma conta de **Administrador**. Será exigida para contas de **Usuário** antes que tenham acesso a dados financeiros reais.

**Código de recuperação**

Código de uso único guardado pelo **Administrador** para recuperar acesso à **Conta** quando perde acesso ao **Segundo fator**.

**Recuperação administrativa**

Operação de emergência que devolve acesso ao único **Administrador** quando ele não consegue recuperar a própria **Conta**. A operação encerra as sessões anteriores e exige uma nova senha própria antes de voltar ao painel.

**Sistema financeiro**

Área de trabalho compartilhada pelas contas com perfil **Usuário**.
