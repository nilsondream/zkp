pragma circom 2.0.0;

/*
 * Circuito educativo de validacion de boletos turisticos (Grupo 8).
 *
 * Relacion aritmetica:
 *   publicTag = secret + 7*ticketId + 11*attractionCode
 *               + 13*issueDay + 17*validityDays        (mod r)
 *
 * Restriccion de rango:
 *   prod_{i=1..10} (validityDays - i) = 0
 * que, al ser el campo un dominio de integridad, equivale a
 * 1 <= validityDays <= 10.
 *
 * Senales publicas: ticketId, attractionCode, issueDay, validityDays, publicTag.
 * Senal privada   : secret (witness).
 *
 * ADVERTENCIA: uso academico. No usar para boletos reales.
 */

template TicketCircuit() {
    signal input secret;
    signal input ticketId;
    signal input attractionCode;
    signal input issueDay;
    signal input validityDays;
    signal input publicTag;

    // --- Restriccion de rango: producto de factores (grado 2 por paso) ---
    signal p1;
    signal p2;
    signal p3;
    signal p4;
    signal p5;
    signal p6;
    signal p7;
    signal p8;
    signal p9;
    signal p10;

    p1  <== validityDays - 1;
    p2  <== p1  * (validityDays - 2);
    p3  <== p2  * (validityDays - 3);
    p4  <== p3  * (validityDays - 4);
    p5  <== p4  * (validityDays - 5);
    p6  <== p5  * (validityDays - 6);
    p7  <== p6  * (validityDays - 7);
    p8  <== p7  * (validityDays - 8);
    p9  <== p8  * (validityDays - 9);
    p10 <== p9  * (validityDays - 10);

    p10 === 0;

    // --- Relacion algebraica del boleto ---
    signal tag;
    tag <== secret
           + 7  * ticketId
           + 11 * attractionCode
           + 13 * issueDay
           + 17 * validityDays;

    tag === publicTag;
}

component main {public [ticketId, attractionCode, issueDay, validityDays, publicTag]} = TicketCircuit();
