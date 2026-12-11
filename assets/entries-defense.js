/* Atlas Gate Publishing: PAC decisions library, defense side entries.
   Published December 11, 2026, as the defense library for the Law page
   builders. Drafted December 10, 2026, from the opinions themselves;
   sources per entry are mapped in entries-defense-SOURCES.md in the
   expansion folder.

   These are the binding opinions in which the Counselor upheld the
   public body: the denial, redaction, or meeting practice the
   requester or complainant challenged was held lawful. They are in
   the library so the builders KNOW them. A requester letter must
   never cite one as support. The ten FOIA entries also live, merged,
   in assets/pac-decisions.js, where the FOIA track reads them; the
   three Open Meetings Act entries (13-010, 14-003, 21-011) live only
   here, and the OMA track reads them from the global this file sets.

   Schema matches assets/pac-decisions.js with three differences, directed
   for this set: (1) every entry carries side: 'agency'; (2) the proposition
   states what the opinion warns a requester, meaning the fact pattern that
   loses under it; (3) the letter sentence field is named warningText, and it
   carries a warning the builder may show the user on screen. It is never a
   sentence for a letter to the Public Access Counselor. (The OMA track
   builds its on screen warning from the entry's cite and holding; the
   FOIA track reads warningText from the merged copies in
   pac-decisions.js. Both fields are carried here so the set stays
   complete under either reader.)

   Every holding was verified against the opinion PDF itself in the FOIA
   library folder 02-pac-binding-opinions/opinions-pdf/ (text layer where
   the PDF carries one; rendered Findings and Conclusions pages at 150 dpi
   where the PDF is a scan). No entry states a holding broader than the
   opinion states. 13 entries. */
var DEFENSE_ENTRIES = [
  {
    id: '21-002', kind: 'binding opinion', year: 2021,
    cite: 'Binding Opinion 21-002 (2021)',
    side: 'agency',
    keys: { what: ['denied'], exemption: '(a)', topics: ['names'] },
    holding: 'The Village of Bartlett Police Department properly denied a request for records concerning a complaint and an investigation touching a child victim of a criminal sexual offense. The Juvenile Court Act provision the Village cited did not apply because the suspect was an adult, but section 3 of the Privacy of Child Victims of Criminal Sexual Offenses Act prohibits disclosure of information identifying a child victim, so that information was exempt under Section 7(1)(a); private information was properly withheld under Section 7(1)(b); and the Village proved under Section 7(1)(c) that the privacy interests of the alleged victim and the suspect outweighed the requester interest and the public interest in disclosure.',
    proposition: 'A requester loses where the records identify a child who is a victim or alleged victim of a criminal sexual offense: identifying information is prohibited from disclosure by statute, and the Section 7(1)(c) balance can go entirely to the body even against a news media requester.',
    warningText: 'Warning: in Binding Opinion 21-002 (2021), the Counselor upheld a denial of records identifying a child victim of a criminal sexual offense, because a State statute prohibits disclosure of that identifying information and the privacy interests of the alleged victim and the suspect outweighed the public interest in disclosure.'
  },
  {
    id: '23-010', kind: 'binding opinion', year: 2023,
    cite: 'Binding Opinion 23-010 (2023)',
    side: 'agency',
    keys: { what: ['denied'], exemption: '7.5(bb)', topics: ['names'] },
    holding: 'The Village of La Grange properly withheld police reports concerning fights involving high school students. Under Section 7.5(bb) of FOIA, law enforcement records relating to a minor who has been investigated, arrested, or taken into custody are confidential under the Juvenile Court Act and exempt in their entireties. Because none of the withheld reports solely concerned the adult arrestee, no part of any report could be disclosed to an unauthorized party, and the public interest in disclosure plays no part in the Section 7.5(bb) analysis. The Village complied with Section 2.15 by disclosing the adult arrestee arrest information sheet, arrest card, and mugshot report.',
    proposition: 'A requester loses on any police report that relates to a minor investigated, arrested, or taken into custody, even a report that also concerns an adult: the report is withheld whole, redaction is not an option, and public interest arguments do not apply.',
    warningText: 'Warning: in Binding Opinion 23-010 (2023), the Counselor held that police reports relating to a minor are exempt in their entireties under Section 7.5(bb), including the parts of a report that concern an adult, and that the public interest in disclosure does not change that result.'
  },
  {
    id: '20-003', kind: 'binding opinion', year: 2020,
    cite: 'Binding Opinion 20-003 (2020)',
    side: 'agency',
    keys: { what: ['partial'], exemption: '(c)', topics: ['names'] },
    holding: 'The Illinois Department of Agriculture violated FOIA by redacting the names of owners, principal officers, and board members, and the facility addresses, from adult use cultivation center license applications, because the Cannabis Regulation and Tax Act does not prohibit disclosure of those applications. But the Department properly redacted the dates of birth of principal officers and board members under Section 7(1)(c): dates of birth are highly personal information, and no legitimate public interest in disclosing them outweighed the privacy rights of those individuals.',
    proposition: 'A requester loses the part of a fight that demands dates of birth of private individuals, even public facing officers of a licensed business: dates of birth are highly personal information whose disclosure is a clearly unwarranted invasion of personal privacy under Section 7(1)(c).',
    warningText: 'Warning: in Binding Opinion 20-003 (2020), the Counselor ordered the names and addresses on license applications disclosed but upheld the redaction of dates of birth, holding that dates of birth are highly personal and that no legitimate public interest in them outweighed the privacy rights of the individuals.'
  },
  {
    id: '24-012', kind: 'binding opinion', year: 2024,
    cite: 'Binding Opinion 24-012 (2024)',
    side: 'agency',
    keys: { what: ['partial'], exemption: '(b)', topics: ['names'] },
    holding: 'The Central Illinois Regional Dispatch Center properly redacted the home and personal telephone numbers of witnesses to a traffic crash from 911 call recordings. Home and personal telephone numbers are private information under Section 2(c-5), exempt under Section 7(1)(b), and the definition contains no exception for them; no provision of FOIA, another law, or a court order required their disclosure. The command in Section 7(1)(d)(iv) that the identities of witnesses to traffic crashes be provided does not extend to their home or personal telephone numbers.',
    proposition: 'A requester loses a demand for home or personal telephone numbers, including the numbers of traffic crash witnesses whose identities must be provided: the numbers are categorically private information under Sections 2(c-5) and 7(1)(b).',
    warningText: 'Warning: in Binding Opinion 24-012 (2024), the Counselor held that home and personal telephone numbers are private information exempt under Section 7(1)(b), and that even the rule requiring disclosure of the identities of traffic crash witnesses does not reach their telephone numbers.'
  },
  {
    id: '23-002', kind: 'binding opinion', year: 2023,
    cite: 'Binding Opinion 23-002 (2023)',
    side: 'agency',
    keys: { what: ['partial'], exemption: '(f)', topics: ['factual'] },
    holding: 'The Illinois Mathematics and Science Academy properly withheld the written free response answers to an employee survey under Section 7(1)(f). IMSA demonstrated that the responses to survey questions soliciting opinions were used in the pre-decisional, deliberative process of evaluating the school principal, and sustained its burden of proving by clear and convincing evidence that the records are pre-decisional, deliberative intra-agency communications exempt under Section 7(1)(f).',
    proposition: 'A requester loses where the records are opinions that the body actually used in a pre-decisional deliberative process, such as survey responses gathered to evaluate an official: Section 7(1)(f) protects them, unlike purely factual material.',
    warningText: 'Warning: in Binding Opinion 23-002 (2023), the Counselor upheld withholding employee survey responses under Section 7(1)(f) because the body proved the opinion responses were used in the deliberative process of evaluating its principal.'
  },
  {
    id: '25-012', kind: 'binding opinion', year: 2025,
    cite: 'Binding Opinion 25-012 (2025)',
    side: 'agency',
    keys: { what: ['partial'], exemption: '(k)' },
    holding: 'The Will County Land Use Department properly withheld two construction related technical documents under Section 7(1)(k). The documents concerned a proposed private solar facility, and the Department proved by clear and convincing evidence that they are construction related technical documents for a project that will not be constructed or developed in whole or in part with public funds.',
    proposition: 'A requester loses on architects plans, engineers technical submissions, and other construction related technical documents for a project built without public funds: Section 7(1)(k) exempts them without any security showing.',
    warningText: 'Warning: in Binding Opinion 25-012 (2025), the Counselor upheld withholding construction related technical documents for a privately funded project under Section 7(1)(k), which exempts such documents when no public funds are used to construct or develop the project.'
  },
  {
    id: '26-009', kind: 'binding opinion', year: 2026,
    cite: 'Binding Opinion 26-009 (2026)',
    side: 'agency',
    keys: { what: ['denied'], exemption: '(x)' },
    holding: 'The City of Chicago Department of Water Management properly denied a request for records detailing the exact locations of all surface water drainage infrastructure for a specified area of the City. The withheld atlases and GIS mapping data detail the locations of sewers, storm mains, and access points. Section 7(1)(x) exempts maps and other records regarding the location or security of generation, transmission, distribution, storage, gathering, treatment, or switching facilities owned by a utility; the Department is a public utility and its surface water drainage infrastructure constitutes gathering facilities; and a body withholding records under Section 7(1)(x) is not required to prove that the records pertain to the security of those facilities or that disclosure would jeopardize security.',
    proposition: 'A requester loses a request for the exact locations of a utility water, sewer, or drainage infrastructure: Section 7(1)(x) exempts location records as such, and the body need not prove any security harm from disclosure.',
    warningText: 'Warning: in Binding Opinion 26-009 (2026), the Counselor held that maps and data showing the locations of a utility gathering facilities are exempt under Section 7(1)(x), and that the body does not have to prove disclosure would jeopardize security.'
  },
  {
    id: '14-013', kind: 'binding opinion', year: 2014,
    cite: 'Binding Opinion 14-013 (2014)',
    side: 'agency',
    keys: { what: ['denied'], exemption: '(e-5)' },
    holding: 'The Illinois Department of Corrections properly denied an inmate request for copies of IDOC Administrative Directives under Section 7(1)(e-5), which exempts records requested by persons committed to the Department of Corrections if those materials are available in the library of the correctional facility where the inmate is confined. Records are available within the meaning of Section 7(1)(e-5) if the inmate has access to inspect them in the prison library; the Department is not required to allow the inmate to make photocopies of the records, or to furnish copies of them, for the exemption to apply.',
    proposition: 'A requester who is a person committed to the Department of Corrections loses a demand for copies of records that are available for inspection in the library of the facility where the requester is confined, even though the requester cannot photocopy or keep them.',
    warningText: 'Warning: in Binding Opinion 14-013 (2014), the Counselor held that Section 7(1)(e-5) lets the Department of Corrections deny an inmate copies of records available for inspection in the library of the facility where the inmate is confined, and that the Department need not allow photocopies for the records to count as available.'
  },
  {
    id: '22-009', kind: 'binding opinion', year: 2022,
    cite: 'Binding Opinion 22-009 (2022)',
    side: 'agency',
    keys: { what: ['denied'], exemption: '7.5(zz)', topics: ['names'] },
    holding: 'The City of Berwyn properly denied a request for identifying information for each City employee in a position covered by the collective bargaining agreement with SEIU Local 73, including full names, work contact information, and each employee union. Section 7.5(zz) of FOIA exempts information prohibited from disclosure under the Illinois Public Labor Relations Act, and Section 6(c-5) of that Act prohibits disclosing any information personally identifying employee membership or membership status in a labor organization. Answering the request would necessarily have revealed which specific employees are members of the union or eligible to join it as part of the bargaining unit.',
    proposition: 'A requester loses where answering would identify which named employees belong to, or are eligible for, a union: information personally identifying employee union membership or membership status is prohibited from disclosure by the Illinois Public Labor Relations Act and exempt under Section 7.5(zz).',
    warningText: 'Warning: in Binding Opinion 22-009 (2022), the Counselor held that a city properly denied a request that would have identified which employees are union members or eligible for the bargaining unit, because the Illinois Public Labor Relations Act prohibits disclosing information personally identifying union membership or membership status.'
  },
  {
    id: '22-001', kind: 'binding opinion', year: 2022,
    cite: 'Binding Opinion 22-001 (2022)',
    side: 'agency',
    keys: { what: ['denied'], exemption: '(m)' },
    holding: 'The Kane County State\'s Attorney\'s Office properly denied a request under Section 7(1)(m). The withheld record was a confidential attorney client communication created for the purpose of providing legal guidance to County Board members on a specific issue, and the office sustained its burden of proving that by clear and convincing evidence. Communications between an attorney and a client for the primary purpose of managing general public relations issues do not fall within the scope of the attorney client privilege, but this record provided legal guidance and did not provide public relations advice or devise a strategy for conveying information to the public or the media.',
    proposition: 'A requester loses where the withheld record is genuinely a confidential communication in which the body attorney gives legal advice on a specific issue: Section 7(1)(m) protects it, and the public relations argument helps only if the primary purpose of the record was public relations rather than legal guidance.',
    warningText: 'Warning: in Binding Opinion 22-001 (2022), the Counselor upheld a denial under Section 7(1)(m) because the record was a confidential attorney client communication created to give legal guidance on a specific issue, not public relations advice.'
  },
  {
    id: '21-011', kind: 'binding opinion', year: 2021,
    cite: 'Binding Opinion 21-011 (2021)',
    side: 'agency',
    keys: { track: 'oma', what: ['access-convenience'], topics: ['remote-meeting', 'access'] },
    holding: 'The Board of Education of Jersey Community Unit School District No. 100 did not violate OMA by holding its September 16, 2021, meeting remotely via Zoom. A statewide gubernatorial disaster declaration related to public health concerns was in effect at the time of the meeting, satisfying Section 7(e)(1); the Board president, as head of the public body, determined that an in-person meeting was not practical or prudent because of the COVID-19 pandemic, satisfying Section 7(e)(2); and the Board livestreamed the meeting so that the public could contemporaneously hear all discussion, testimony, and roll call votes, satisfying Section 7(e)(4).',
    proposition: 'A complainant loses a challenge to a remote meeting held while a disaster declaration is in effect, where the head of the public body determined that an in-person meeting was not practical or prudent because of the disaster and the public could contemporaneously hear the discussion, testimony, and votes, even if the body held other meetings in person and even if the stated reasons for meeting remotely are disputed.',
    warningText: 'Warning: in Binding Opinion 21-011 (2021), the Counselor held that a school board lawfully held a meeting remotely under Section 7(e) of OMA because a disaster declaration was in effect, the board president had determined that an in-person meeting was not practical or prudent, and the meeting was livestreamed so the public could hear all discussion, testimony, and roll call votes.'
  },
  {
    id: '14-003', kind: 'binding opinion', year: 2014,
    cite: 'Binding Opinion 14-003 (2014)',
    side: 'agency',
    keys: { track: 'oma', what: ['agenda-final-action'], topics: ['agenda', 'notice'] },
    holding: 'The St. Clair Township Board did not violate OMA by posting an amended agenda less than 48 hours before its January 28, 2014, meeting, in which two action items on the original agenda were deleted and two similar items were added under the Executive Session heading. Section 2.02 does not prohibit a public body from deleting items for consideration from a posted agenda within the posting period, a public body is not required to take final action on a matter because the item appears on the agenda, and OMA does not require notice in the agenda of topics to be considered in closed session.',
    proposition: 'A complainant loses where the complaint is only that the body revised its agenda inside the 48 hour window by deleting items or by moving topics into closed session: the 48 hour posting rule governs taking final action on a matter, not agenda revisions of that kind.',
    warningText: 'Warning: in Binding Opinion 14-003 (2014), the Counselor held that a township board did not violate OMA by amending its agenda less than 48 hours before a meeting to delete items and add topics under its Executive Session heading, because Section 2.02 does not prohibit deleting items from a posted agenda and OMA does not require agenda notice of closed session topics.'
  },
  {
    id: '13-010', kind: 'binding opinion', year: 2013,
    cite: 'Binding Opinion 13-010 (2013)',
    side: 'agency',
    keys: { track: 'oma', what: ['closed-session-final-action', 'public-recital'], topics: ['closed-session', 'final-action', 'recital'], exception: '(c)(1)' },
    holding: 'The Springfield Public School District No. 186 Board did not violate OMA in selecting an interim superintendent. Discussing the appointment in sessions closed pursuant to Section 2(c)(1) was proper; the Board did not take final action in a closed meeting, because its closed session votes only authorized its attorney to ask the candidate whether he would consider serving and informally agreed to include the appointment on the agenda of its March 5, 2013, meeting and to issue a press release announcing the intended vote; and before voting to appoint the interim superintendent in open session on March 5, 2013, the Board complied with Section 2(e) by publicly reciting the nature of the matter under consideration and informing the public of the business being conducted.',
    proposition: 'A complainant loses a closed session final action claim where the body only discussed a personnel appointment and lined it up in closed session, publicly announced the coming vote, and then voted in open session after publicly reciting the nature of the matter under Section 2(e).',
    warningText: 'Warning: in Binding Opinion 13-010 (2013), the Counselor held that a school board took no final action in closed session where it discussed an interim superintendent appointment under Section 2(c)(1), publicly announced the planned vote, and made the appointment in open session after publicly reciting the nature of the matter.'
  }
];

/* Exposure, on the contract the Open Meetings Act track reads: the
   track looks for window.AtlasGateDefenseDecisions first and
   window.AtlasGateDefenseEntries second, and honors these entries
   only as on screen warnings, never as citations. The bare
   DEFENSE_ENTRIES name is kept for the test harnesses. */
if (typeof window !== 'undefined') {
  window.AtlasGateDefenseDecisions = DEFENSE_ENTRIES;
  window.AtlasGateDefenseEntries = DEFENSE_ENTRIES;
}
if (typeof globalThis !== 'undefined') {
  globalThis.AtlasGateDefenseDecisions = DEFENSE_ENTRIES;
  globalThis.AtlasGateDefenseEntries = DEFENSE_ENTRIES;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DEFENSE_ENTRIES;
}
