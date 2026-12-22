## ADDED Requirements

### Requirement: Costo con fragmentos en tiempo lineal
El cálculo de alias y costo MUST recorrer cada fragmento una sola vez por documento, y MUST seguir sumando sus alias y su costo por cada uso.

#### Scenario: CA-5 falla 28 con fragmentos encadenados
- **GIVEN** (Dado) un documento con 12 fragmentos en cadena, donde cada uno usa dos veces al siguiente
- **WHEN** (Cuando) se valida
- **THEN** (Entonces) la regla lee la selección de cada fragmento una cantidad fija de veces (no una por cada uso), y la operación se rechaza con `TOO_MANY_REQUESTS` porque el costo se suma por cada uso
