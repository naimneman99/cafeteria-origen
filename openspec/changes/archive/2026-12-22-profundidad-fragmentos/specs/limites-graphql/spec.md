## ADDED Requirements

### Requirement: Profundidad con fragmentos en tiempo lineal
El cálculo de profundidad MUST recorrer cada fragmento una sola vez por documento, sin importar cuántas veces se use, y MUST seguir contando los niveles que aporta cada fragmento.

#### Scenario: CA-5 falla 27 con fragmentos encadenados
- **GIVEN** (Dado) un documento con 12 fragmentos en cadena, donde cada uno usa dos veces al siguiente
- **WHEN** (Cuando) se valida
- **THEN** (Entonces) la regla lee la selección de cada fragmento una cantidad fija de veces (no una por cada uso), y una consulta de 8 niveles armada con fragmentos se sigue rechazando con «La consulta supera la profundidad máxima permitida (6).»
