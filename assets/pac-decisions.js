/* Atlas Gate Publishing: PAC decisions library, version one, December 10, 2026.
   The verified Public Access Counselor decisions the Request for Review
   builder (assets/request-builder.js) can cite. This file is data only.
   The builder loads it from this repository at run time; there is no
   external service and no separate lookup. Updating the library is a
   commit to this repository.

   Every entry is a decision whose text, or a full verified digest of its
   text, was read in our files before the entry was written. Sources: the
   PAC binding opinion library project files (the topic digests and the
   catalog in the FOIA library, built from reading all 233 binding
   opinions, 2010 to 2026); Public Access Opinion 19-005 and the
   determination in 2022 PAC 69962, each read in full from the captured
   opinion documents. No decision is entered here from memory, and no
   entry states a holding broader than the decision states.

   Entry fields: id (the citation the letter uses), kind, year, cite,
   keys (what: the builder outcomes the decision matches; exemption: a
   fragment matched against the exemption text the user enters;
   topics: admin, factual, names, segregability), holding (the decision
   in plain words), proposition (what it supports in a letter), and
   letterText (the sentence the builder slots into a generated letter). */
(function () {
  var DECISIONS = [
    {
      id: '12-001', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-001 (2012)',
      keys: { what: ['recurrent'] },
      holding: 'A village improperly classified two requesters as recurrent requesters. Their requests met no threshold in Section 2(g), and the body could not treat two people as one requester to build a count.',
      proposition: 'The recurrent requester thresholds in Section 2(g) are enforced as written, count and all.',
      letterText: 'In Binding Opinion 12-001 (2012), the Counselor held that a village improperly classified two requesters as recurrent requesters: their requests did not meet any threshold in Section 2(g), and the body could not treat two people as one requester to build a count.'
    },
    {
      id: '12-002', kind: 'binding opinion', year: 2012,
      cite: 'Binding Opinion 12-002 (2012)',
      keys: { what: ['silence'] },
      holding: 'Under Section 3(d), public bodies must respond to a request for records within five business days after receipt of the request.',
      proposition: 'The five business day clock in Section 3(d).',
      letterText: 'In Binding Opinion 12-002 (2012), the Counselor stated the rule of Section 3(d): a public body must respond to a request within five business days after receiving it.'
    },
    {
      id: '13-013', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-013 (2013)',
      keys: { what: ['partial'] },
      holding: 'A body that produces part of a request must furnish the nonexempt records and issue a written denial for the records it does not provide.',
      proposition: 'A partial production without a written denial for the withheld part is unlawful.',
      letterText: 'In Binding Opinion 13-013 (2013), the Counselor held that a body must furnish the nonexempt records and issue a written denial for the records it does not provide.'
    },
    {
      id: '13-018', kind: 'binding opinion', year: 2013,
      cite: 'Binding Opinion 13-018 (2013)',
      keys: { what: [] },
      holding: 'A public body may not charge a requester for a third party contractor to locate and retrieve records in a request that is not for a commercial purpose.',
      proposition: 'Contractor pass through charges are not lawful fees on a noncommercial request.',
      letterText: 'In Binding Opinion 13-018 (2013), the Counselor held that a public body may not charge a requester for a third party contractor to locate and retrieve records in a request that is not for a commercial purpose.'
    },
    {
      id: '14-007', kind: 'binding opinion', year: 2014,
      cite: 'Binding Opinion 14-007 (2014)',
      keys: { what: ['silence'] },
      holding: 'A body that fails to respond within the statutory period may not then treat the request as unduly burdensome.',
      proposition: 'Missing the clock forfeits the unduly burdensome argument.',
      letterText: 'In Binding Opinion 14-007 (2014), the Counselor held that a body that missed its response deadline may not then treat the request as unduly burdensome.'
    },
    {
      id: '15-011', kind: 'binding opinion', year: 2015,
      cite: 'Binding Opinion 15-011 (2015)',
      keys: { what: ['silence'] },
      holding: 'A body that fails to respond within the statutory period may not then deny the request as unduly burdensome.',
      proposition: 'Missing the clock forfeits the unduly burdensome argument.',
      letterText: 'In Binding Opinion 15-011 (2015), the Counselor held the same: a late body may not then deny the request as unduly burdensome.'
    },
    {
      id: '16-004', kind: 'binding opinion', year: 2016,
      cite: 'Binding Opinion 16-004 (2016)',
      keys: { what: ['silence', 'extended'] },
      holding: 'A response under the Act is one of three things: provide the records, properly extend the time for response under Section 3(e), or deny the request in whole or in part. A body that does none of the three violates Sections 3(a) and 3(d), and an extension must be a proper Section 3(e) extension with timely notice.',
      proposition: 'An extension that is not proper under Section 3(e) is no response at all.',
      letterText: 'In Binding Opinion 16-004 (2016), the Counselor held that a response under the Act is one of three things: provide the records, properly extend the time for response under Section 3(e), or deny the request in whole or in part, and that a body which does none of the three violates Sections 3(a) and 3(d).'
    },
    {
      id: '17-014', kind: 'binding opinion', year: 2017,
      cite: 'Binding Opinion 17-014 (2017)',
      keys: { what: ['silence'] },
      holding: 'A public body may require a requester to specify a purpose only to determine commercial purpose or whether to grant a fee waiver, under Section 3(c). The Act contains no provision allowing a body to deny a request because of its view of the requester purpose. The opinion also notes, at note 15, that a body that misses its response deadline may not impose copying fees.',
      proposition: 'Purpose based denials, and fees after a missed deadline.',
      letterText: 'In Binding Opinion 17-014 (2017), the Counselor held that a public body may require a requester to specify a purpose only to determine commercial purpose or whether to grant a fee waiver, under Section 3(c), and that the Act contains no provision allowing a body to deny a request because of its view of the requester purpose.'
    },
    {
      id: '18-002', kind: 'binding opinion', year: 2018,
      cite: 'Binding Opinion 18-002 (2018)',
      keys: { topics: ['names'] },
      holding: 'The names of municipal water account holders are subject to disclosure, and a city violated the Act by redacting non-exempt information from a record it furnished.',
      proposition: 'Names in a produced record are not private information to be blacked out as a class.',
      letterText: 'In Binding Opinion 18-002 (2018), the Counselor held that the names of municipal water account holders are subject to disclosure, and that a city violated the Act by redacting non-exempt information from a record it produced.'
    },
    {
      id: '19-005', kind: 'binding opinion', year: 2019,
      cite: 'Binding Opinion 19-005 (2019)',
      keys: { topics: ['factual'] },
      holding: 'Section 7(1)(f) does not exempt purely factual information unless it is inextricably intertwined with deliberative material. A police department was directed to disclose a calendar that was a listing of officers with their work schedules and duties, because the entries were purely factual.',
      proposition: 'Listings, schedules, and other purely factual records are factual records, and an exemption aimed at protected content does not reach them on that character alone.',
      letterText: 'In Binding Opinion 19-005 (2019), the Counselor held that Section 7(1)(f) does not exempt purely factual information, and directed a police department to disclose a calendar that was a listing of officers with their work schedules and duties, because the entries were purely factual.'
    },
    {
      id: '21-001', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-001 (2021)',
      keys: { what: ['burdensome', 'voluminous'] },
      holding: 'A body may not deny a request as unduly burdensome under Section 3(g) without first conferring with the requester in an effort to narrow the request.',
      proposition: 'No conferring, no unduly burdensome denial.',
      letterText: 'In Binding Opinion 21-001 (2021), the Counselor held that a body may not deny a request as unduly burdensome under Section 3(g) without first conferring with the requester in an effort to narrow the request.'
    },
    {
      id: '21-005', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-005 (2021)',
      keys: { topics: ['admin'] },
      holding: 'A police department improperly withheld basic employee attendance records. Routine attendance records are not exempt under Section 7(1)(d)(v) or Section 7(1)(d)(vi).',
      proposition: 'Routine administrative records of a police department are not investigative records under Section 7(1)(d).',
      letterText: 'In Binding Opinion 21-005 (2021), the Counselor held that a police department improperly withheld basic employee attendance records, which are not exempt under Section 7(1)(d)(v) or Section 7(1)(d)(vi); routine records of who was on duty are administrative, not investigative.'
    },
    {
      id: '21-007', kind: 'binding opinion', year: 2021,
      cite: 'Binding Opinion 21-007 (2021)',
      keys: { topics: ['names'] },
      holding: 'Names are not exempt as personal information absent private or confidential circumstances that outweigh the public interest in disclosure. A city clerk office improperly withheld the names of people who received residential parking exception letters.',
      proposition: 'A name, without more, is not exempt personal or private information.',
      letterText: 'In Binding Opinion 21-007 (2021), the Counselor held that names are not exempt as personal information absent private or confidential circumstances that outweigh the public interest in disclosure, and directed disclosure of the names of people who had received residential parking exception letters.'
    },
    {
      id: '22-002', kind: 'binding opinion', year: 2022,
      cite: 'Binding Opinion 22-002 (2022)',
      keys: { exemption: '(d)(vii)' },
      holding: 'Section 7(1)(d)(vii) requires the public body to prove that the investigation is ongoing and that disclosure of the information would obstruct the investigation. A village police department violated the Act by improperly denying a request.',
      proposition: 'Under Section 7(1)(d)(vii), ongoing status alone is not enough; obstruction by disclosure must be proved.',
      letterText: 'In Binding Opinion 22-002 (2022), the Counselor held that Section 7(1)(d)(vii) requires the body to prove two things: that the investigation is ongoing, and that disclosure of the information would obstruct it.'
    },
    {
      id: '23-007', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-007 (2023)',
      keys: { what: ['burdensome'] },
      holding: 'An unduly burdensome denial of a categorical request was improper.',
      proposition: 'Categorical form alone does not make a request unduly burdensome.',
      letterText: 'In Binding Opinion 23-007 (2023), the Counselor held that an unduly burdensome denial of a categorical request was improper.'
    },
    {
      id: '23-008', kind: 'binding opinion', year: 2023,
      cite: 'Binding Opinion 23-008 (2023)',
      keys: { what: ['commercial'] },
      holding: 'The only binding opinion deciding a commercial purpose determination. Commercial purpose under Section 2(c-10) means the use of public records for sale, resale, or solicitation or advertisement for sales or services, and the question on review under Section 9.5(b) is whether the facts support that use. The body pointed to no facts of commercial use and the designation was set aside. The fees in Section 6(f) apply only to requests for a commercial purpose.',
      proposition: 'A commercial label needs facts of sale, resale, or solicitation use; Section 6(f) hourly fees follow the label and cannot prove it.',
      letterText: 'In Binding Opinion 23-008 (2023), the Counselor held that commercial purpose, under Section 2(c-10), means the use of public records for sale, resale, or solicitation or advertisement for sales or services, that the question on review is whether the facts support that use, and that Section 6(f) hourly fees apply only to requests for a commercial purpose.'
    },
    {
      id: '24-011', kind: 'binding opinion', year: 2024,
      cite: 'Binding Opinion 24-011 (2024)',
      keys: { exemption: '(d)(i)' },
      holding: 'A police department violated the Act by withholding all records responsive to a request under Section 7(1)(d)(i). The body must prove how disclosure of all of the records withheld would interfere with a pending law enforcement investigation.',
      proposition: 'A blanket Section 7(1)(d)(i) claim over every record withheld fails without a record by record showing of interference.',
      letterText: 'In Binding Opinion 24-011 (2024), the Counselor held that a police department violated the Act by withholding all records responsive to a request under Section 7(1)(d)(i), because the body must prove how disclosure of all of the records withheld would interfere with a pending law enforcement investigation.'
    },
    {
      id: '25-013', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-013 (2025)',
      keys: { what: [] },
      holding: 'A flat charge to deliver a record by email was an improper fee, because under Section 6(a) the fee for records furnished in an electronic format may not exceed the cost of the storage medium, unless another statute expressly applies paper copy fees to electronic copies.',
      proposition: 'No flat fees for electronic delivery beyond the cost of the medium.',
      letterText: 'In Binding Opinion 25-013 (2025), the Counselor held that a flat charge to deliver a record by email was an improper fee under Section 6(a).'
    },
    {
      id: '25-014', kind: 'binding opinion', year: 2025,
      cite: 'Binding Opinion 25-014 (2025)',
      keys: { what: [] },
      holding: 'A charge calculated from the time spent redacting records was improper, and under Section 6(a) the ceiling for records furnished in an electronic format is the actual cost of purchasing a recording medium.',
      proposition: 'Redaction time is not a lawful fee component.',
      letterText: 'In Binding Opinion 25-014 (2025), the Counselor held that a charge calculated from the time spent redacting records was improper under Section 6(a).'
    },
    {
      id: '2022-PAC-69962', kind: 'determination', year: 2024,
      cite: 'Determination in Request for Review 2022 PAC 69962 (2024)',
      keys: { topics: ['segregability'] },
      holding: 'Reviewing a withheld police background check report portion by portion, the Counselor office held that the strictly factual information in it had been improperly withheld under Section 7(1)(f), held that the body had not demonstrated by clear and convincing evidence that other portions were exempt under Section 7(1)(a), and directed disclosure of the remaining information.',
      proposition: 'Withheld records are tested portion by portion; what the body cannot prove exempt must be produced.',
      letterText: 'In its determination in Request for Review 2022 PAC 69962 (2024), the Counselor office reviewed a withheld report portion by portion, held that the strictly factual information in it had been improperly withheld, held that the body had not demonstrated by clear and convincing evidence that other portions were exempt, and directed disclosure of the remaining information.'
    }
  ];
  if (typeof window !== 'undefined') window.AtlasGatePacDecisions = DECISIONS;
  if (typeof globalThis !== 'undefined') globalThis.AtlasGatePacDecisions = DECISIONS;
  if (typeof module !== 'undefined' && module.exports) module.exports = DECISIONS;
})();
