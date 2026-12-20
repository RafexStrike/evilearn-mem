# EviLearn-Mem: পূর্ণ আর্কিটেকচার, গণিত ও অ্যালগরিদম

**সংস্করণ:** গবেষণা-প্রস্তাব ১.০  
**ভাষা:** সহজ বাংলা  
**লক্ষ্য:** HippoRAG-Edu-এর চেয়ে ভালো learner-memory system তৈরি ও পরীক্ষা করা।

> **গুরুত্বপূর্ণ বৈজ্ঞানিক সীমা:** EviLearn-Mem একটি প্রস্তাবিত আর্কিটেকচার। এটি HippoRAG-Edu-কে ইতিমধ্যে হারিয়েছে—এমন দাবি করা হচ্ছে না। নিচের সমীকরণ ও অ্যালগরিদম হলো পরীক্ষাযোগ্য নকশা। কোন অংশ সত্যিই উন্নতি আনে, তা ablation এবং বাস্তব learner data দিয়ে যাচাই করতে হবে।

---

## ১. সমস্যাটি কী?

একজন শিক্ষার্থী একটি প্রশ্নের উত্তর ভুল দিল। শুধু এই তথ্য দিয়ে তার জ্ঞানের অবস্থা বোঝা যায় না। ভুলের কারণ হতে পারে:

- prerequisite ধারণা জানা নেই;
- ধারণাটি জানে, কিন্তু প্রয়োগ করতে পারে না;
- একই ভুল ধারণা বারবার ব্যবহার করে;
- প্রশ্নটি ভুল পড়েছে;
- অনুমান করে উত্তর দিয়েছে;
- সাময়িক অসতর্কতা হয়েছে।

একইভাবে, একটি সঠিক উত্তরও mastery প্রমাণ করে না। শিক্ষার্থী অনুমান করতে পারে বা সমাধান মুখস্থ করতে পারে।

তাই সিস্টেমকে আলাদা করে রাখতে হবে:

1. **Observation:** আসলে কী ঘটেছে?
2. **Belief:** পর্যবেক্ষণ থেকে শিক্ষার্থী সম্পর্কে কী অনুমান করা হচ্ছে?
3. **Knowledge structure:** ধারণাগুলোর সম্পর্ক কী?
4. **Intervention:** শিক্ষক কী করেছিলেন এবং ফল কী হয়েছিল?

এই চারটি জিনিস এক জায়গায় মিশিয়ে ফেললে ভুল সিদ্ধান্তের ঝুঁকি বাড়ে।

## ২. EviLearn-Mem-এর মূল ধারণা

EviLearn-Mem চারটি memory store ব্যবহার করে। এগুলো একই learner-এর সঙ্গে যুক্ত, কিন্তু কাজ আলাদা।

```text
                  LEARNER INTERACTION
                         |
                         v
              +----------------------+
              | 1. EVENT LEDGER      |
              | কী ঘটেছে?            |
              | অপরিবর্তিত evidence  |
              +----------------------+
                         |
             +-----------+-----------+
             |           |           |
             v           v           v
       +-----------+ +-----------+ +----------------+
       | EPISODIC  | | CURRICULUM| | BELIEF STATE   |
       | MEMORY    | | GRAPH     | | MEMORY         |
       | ঘটনা      | | ধারণার    | | কী জানে এবং    |
       | ও প্রেক্ষাপট| | সম্পর্ক   | | কতটা নিশ্চিত   |
       +-----------+ +-----------+ +----------------+
             |           |           |
             +-----------+-----------+
                         |
                         v
              +----------------------+
              | 4. PROCEDURAL MEMORY |
              | কোন teaching action  |
              | কী ফল দিয়েছিল?       |
              +----------------------+
                         |
                         v
              HYBRID RETRIEVAL
                         |
                         v
              EVIDENCE + UNCERTAINTY
                         |
                         v
              INSTRUCTION POLICY
                         |
                         v
                LEARNER RESPONSE
                         |
                         v
              UPDATE + CONSOLIDATE
```

### ২.১ Event ledger

এটি মূল ঘটনা সংরক্ষণ করে। এখানে পুরোনো observation overwrite করা হবে না। ভুল হলে সংশোধনের জন্য নতুন correction event যোগ হবে।

একটি event-এর উদাহরণ:

```json
{
  "event_id": "evt_104",
  "learner_id": "learner_7",
  "timestamp": "2026-12-20T10:30:00+06:00",
  "item_id": "js_async_12",
  "concept_ids": ["async_io", "event_loop"],
  "answer": "...",
  "correct": false,
  "latency_ms": 42000,
  "hint_count": 2,
  "attempt_no": 2,
  "source": "quiz",
  "confidence_self_report": null
}
```

মূল নিয়ম: **ঘটনা এবং ঘটনা সম্পর্কে অনুমান এক জিনিস নয়।** `correct=false` একটি observation। “শিক্ষার্থী event loop বোঝে না” একটি hypothesis।

### ২.২ Episodic memory

একটি episode হলো একটি অর্থপূর্ণ learning segment। HippoRAG-Edu পাঁচটি interaction দিয়ে fixed episode বানায়। EviLearn-Mem-এ fixed পাঁচটি বাধ্যতামূলক নয়।

Episode শেষ হবে যখন:

- ধারণা বা কাজের লক্ষ্য বদলায়;
- learner একটি ব্যাখ্যা বা সমাধান শেষ করে;
- দীর্ঘ বিরতি হয়;
- একই task-এর একটি গুরুত্বপূর্ণ correction ঘটে;
- নির্দিষ্ট interaction limit পূরণ হয়।

প্রথম implementation-এ সহজ নিয়ম ব্যবহার করা যায়। পরে learned boundary detector পরীক্ষা করা যায়।

Episode structure:

```text
Episode E_i
  learner_id
  start_time, end_time
  event_ids[]
  concept_ids[]
  task_id
  learner_attempts[]
  observed_outcomes[]
  extracted_strategy
  misconception_candidates[]
  embedding
  provenance
```

### ২.৩ Curriculum graph

এই graph-এ শুধু co-occurrence থাকবে না। Edge-এর ধরন নির্দিষ্ট হবে।

```text
[Variable]
    |
    | prerequisite_of
    v
[Function]
    |
    | prerequisite_of
    v
[Callback]
    |
    | prerequisite_of
    v
[Event Loop]
    |
    | related_to
    v
[Async I/O]
```

প্রধান node type:

- `Concept`
- `Skill`
- `Exercise`
- `Misconception`
- `Strategy`
- `Episode`
- `Intervention`

প্রধান edge type:

- `prerequisite_of`
- `part_of`
- `related_to`
- `tests`
- `evidenced_by`
- `caused_by_candidate`
- `corrected_by`
- `used_strategy`

`prerequisite_of` একটি directed relation। `related_to` সাধারণত symmetric হতে পারে। সব edge-কে একই অর্থ দেওয়া যাবে না।

### ২.৪ Belief-state memory

এটি শিক্ষার্থীর প্রকৃত জ্ঞান নয়। এটি জ্ঞান সম্পর্কে সিস্টেমের বর্তমান অনুমান। প্রতিটি concept-এর জন্য রাখতে হবে:

```text
Concept belief:
  mastery_probability
  uncertainty
  evidence_count
  last_evidence_time
  recent_correctness
  misconception_probability
  transfer_evidence
```

এখানে `mastery_probability=0.8` মানে সিস্টেমের মডেল অনুযায়ী mastery হওয়ার সম্ভাবনা ৮০%। এটি বাস্তব সত্যের নিশ্চয়তা নয়।

### ২.৫ Procedural memory

এখানে teaching action-এর ফল রাখা হয়। যেমন:

- hint দিলে learner নিজে সমাধান করতে পেরেছে কি না;
- worked example-এর পর নতুন প্রশ্নে transfer হয়েছে কি না;
- Socratic question-এর পর misconception কমেছে কি না;
- একই intervention বারবার দিয়েও লাভ হয়নি কি না।

একটি intervention record:

```text
learner_id
concept_id
action_type
pre_action_belief
retrieved_evidence_ids
post_action_observation
outcome_label
outcome_confidence
```

শুধু “learner সঠিক উত্তর দিয়েছে” মানেই intervention সফল নয়। নতুন বা ভিন্ন প্রশ্নে transfer যাচাই করা ভালো।

---

## ৩. গাণিতিক মডেল

এখানে প্রয়োজনীয় গণিতকে পাঁচ ভাগে ভাগ করা হয়েছে:

1. Knowledge belief update
2. Misconception update
3. Retrieval scoring
4. Forgetting ও consolidation
5. Intervention selection

প্রথম সংস্করণে সব মডেলকে ছোট রাখা উচিত। পরে data থাকলে জটিল করা যাবে।

## ৩.১ Knowledge belief: Bayesian update

ধরি, concept `c`-এর mastery আছে কি না তা একটি binary latent state:

\[
M_c \in \{0,1\}
\]

সিস্টেমের বর্তমান belief:

\[
p_t = P(M_c=1 \mid D_{1:t})
\]

এখানে `D` হলো এখন পর্যন্ত পাওয়া evidence। নতুন evidence `e_t` এলে Bayes rule:

\[
p_t = \frac{P(e_t\mid M_c=1)p_{t-1}}
{P(e_t\mid M_c=1)p_{t-1}+P(e_t\mid M_c=0)(1-p_{t-1})}
\]

সহজ অর্থ:

- evidence mastery থাকলে যতটা সম্ভাব্য;
- evidence mastery না থাকলে যতটা সম্ভাব্য;
- আগের belief;

এই তিনটি মিলে নতুন belief হয়।

### উদাহরণ

ধরি:

- আগের mastery belief = 0.60
- mastery থাকলে সঠিক উত্তর দেওয়ার সম্ভাবনা = 0.85
- mastery না থাকলেও সঠিক উত্তর দেওয়ার সম্ভাবনা = 0.25
- learner সঠিক উত্তর দিয়েছে

তাহলে:

\[
p_t=\frac{0.85\times0.60}{0.85\times0.60+0.25\times0.40}
=0.836
\]

নতুন belief প্রায় 0.836।

ভুল উত্তর এলে likelihood বদলাবে। যেমন mastery থাকলে ভুল হওয়ার সম্ভাবনা 0.15, mastery না থাকলে ভুল হওয়ার সম্ভাবনা 0.75।

**সতর্কতা:** এই সংখ্যা উদাহরণ। বাস্তব dataset থেকে likelihood estimate বা calibrate করতে হবে। Guessing, slipping, item difficulty এবং hint use আলাদা করে মডেল না করলে belief ভুল হতে পারে।

## ৩.২ সময়ের সঙ্গে belief decay

অনেক দিন evidence না এলে mastery belief কমতে পারে। তবে সব concept একই গতিতে ভুলে যায় না।

একটি সহজ decay model:

\[
p_t^- = p_0 + (p_{last}-p_0)e^{-\lambda_c\Delta t}
\]

যেখানে:

- `p_last` = শেষ belief;
- `p_0` = concept-এর prior mastery rate;
- `Δt` = শেষ evidence থেকে সময়;
- `λ_c` = concept-specific forgetting rate।

`p_t^-` হলো নতুন evidence আসার আগের predicted belief।

এরপর নতুন answer এলে Bayesian update চালাতে হবে।

```text
শেষ belief
   |
   v
সময় পার হয়েছে?
   |
   v
Forgetting model দিয়ে prior কমাও
   |
   v
নতুন evidence এসেছে?
   |
   +---- না ----> predicted belief সংরক্ষণ
   |
  হ্যাঁ
   |
   v
Bayesian evidence update
   |
   v
নতুন belief + uncertainty
```

একটি গুরুত্বপূর্ণ উন্নতি: `λ_c` সবার জন্য এক হবে না। Concept, learner এবং practice pattern অনুযায়ী estimate করতে হবে। তবে learner-এর জন্য খুব কম data থাকলে global prior ব্যবহার করতে হবে।

## ৩.৩ Uncertainty সংরক্ষণ

শুধু mastery probability যথেষ্ট নয়। 0.7 belief-এর পেছনে ২টি evidence আছে, নাকি ৫০টি evidence আছে—এটি গুরুত্বপূর্ণ।

একটি সহজ confidence measure:

\[
C_c = 1 - \frac{H(p_c)}{\log 2}
\]

যেখানে binary entropy:

\[
H(p)=-p\log p-(1-p)\log(1-p)
\]

`C_c` 0 থেকে 1-এর মধ্যে। `p=0.5` হলে uncertainty বেশি এবং confidence কম। `p` 0 বা 1-এর কাছে গেলে confidence বাড়ে।

তবে এই confidence-কে evidence count-এর বিকল্প ভাবা যাবে না। Store করতে হবে:

- posterior probability;
- posterior uncertainty;
- evidence count;
- evidence quality;
- source diversity।

একই ধরনের ১০টি সহজ প্রশ্নের উত্তর ১০টি স্বাধীন, কঠিন transfer task-এর সমান evidence নয়।

## ৩.৪ Misconception memory

Misconception-কে শুধু ভুল উত্তরের tag হিসেবে রাখা যাবে না। একটি misconception হলো নির্দিষ্ট ভুল reasoning pattern।

ধরি misconception `m` আছে কি না:

\[
Z_m \in \{0,1\}
\]

Belief:

\[
q_t=P(Z_m=1\mid D_{1:t})
\]

এটিও Bayesian update দিয়ে করা যায়:

\[
q_t=\frac{P(e_t\mid Z_m=1)q_{t-1}}
{P(e_t\mid Z_m=1)q_{t-1}+P(e_t\mid Z_m=0)(1-q_{t-1})}
\]

কিন্তু evidence likelihood খুব গুরুত্বপূর্ণ। শুধু ভুল উত্তর misconception-এর শক্ত প্রমাণ নয়।

Evidence strength-এর একটি প্রাথমিক rubric:

| Evidence | প্রাথমিক weight |
|---|---:|
| শুধু ভুল final answer | 0.2 |
| একই ভুল পদ্ধতি পুনরাবৃত্তি | 0.5 |
| explanation-এ ভুল ধারণা স্পষ্ট | 0.8 |
| learner নিজে একই ভুল ধারণা পুনরায় নিশ্চিত করে | 0.9 |

এগুলো hand-designed starting values। Human annotation ও validation ছাড়া এগুলোকে scientific truth বলা যাবে না।

Misconception update-এর flow:

```text
ভুল উত্তর
   |
   v
কাজের ধাপ / explanation পরীক্ষা
   |
   +---- reasoning evidence নেই ----> weak evidence
   |
   +---- ভুল নিয়ম দেখা যায় ---------> candidate misconception
   |
   v
আগের একই pattern আছে?
   |
   +---- না ----> provisional hypothesis
   |
   +---- হ্যাঁ --> confidence বাড়াও
   |
   v
পরবর্তী diagnostic question দিয়ে যাচাই
   |
   v
confirmed / rejected / unresolved
```

এখানে `provisional`, `confirmed`, `rejected` state ব্যবহার করা উচিত। LLM-এর অনুমানকে সরাসরি confirmed করা যাবে না।

## ৩.৫ Hybrid retrieval

HippoRAG-Edu graph-এর ওপর Personalized PageRank (PPR) ব্যবহার করে। EviLearn-Mem graph রাখবে, কিন্তু retrieval-এর একমাত্র পদ্ধতি PPR হবে না।

কারণ:

- exact exercise ID বা rare term-এর জন্য BM25 ভালো হতে পারে;
- semantic embedding paraphrase খুঁজতে পারে;
- graph prerequisite বা misconception relation খুঁজতে পারে;
- belief state বর্তমান learner-এর দুর্বল concept শনাক্ত করতে পারে।

প্রথম ধাপ: প্রতিটি retriever আলাদা candidate list দেবে।

```text
                  CURRENT QUERY
                       |
        +--------------+--------------+
        |              |              |
        v              v              v
      BM25          DENSE          GRAPH PPR
   exact words    semantic       concept links
        |              |              |
        +--------------+--------------+
                       |
                       v
              CANDIDATE UNION
                       |
                       v
             LEARNER / TIME FILTER
                       |
                       v
               FEATURE RERANKER
                       |
                       v
                TOP-K EVIDENCE
```

### ৩.৫.১ Candidate score

প্রতিটি candidate episode `e`-এর জন্য features:

- `s_lex`: BM25 score;
- `s_dense`: embedding similarity;
- `s_graph`: PPR score;
- `s_concept`: target concept overlap;
- `s_mis`: misconception relevance;
- `s_time`: temporal relevance;
- `s_prov`: evidence provenance quality;
- `s_dup`: duplicate penalty।

একটি প্রাথমিক linear ranker:

\[
S(e,q,u)=w_1s_{lex}+w_2s_{dense}+w_3s_{graph}
+w_4s_{concept}+w_5s_{mis}+w_6s_{time}+w_7s_{prov}-w_8s_{dup}
\]

সব feature আগে query-wise normalize করতে হবে। নইলে একটি score-এর numerical range অন্য score-কে চাপা দিতে পারে।

`w_i` হাতে স্থির না রেখে training set-এ learning-to-rank পদ্ধতিতে শেখানো যায়। শুরুতে logistic regression বা LambdaMART ব্যবহার করা যায়।

### ৩.৫.২ PPR graph retrieval

Graph adjacency matrix `A` থেকে transition matrix:

\[
P = A D^{-1}
\]

এখানে `D` হলো degree matrix। Implementation-এ row/column convention এক রাখতে হবে। PPR:

\[
r^{(k+1)}=\alpha P^T r^{(k)}+(1-\alpha)s
\]

- `s` = query seed vector;
- `α` = propagation probability;
- `r` = node activation score।

PPR graph-এর সম্পর্ক দিয়ে দূরের episode খুঁজতে সাহায্য করে। কিন্তু graph edge ভুল হলে ভুল episode-ও উপরে উঠতে পারে। তাই provenance এবং relation type রাখতে হবে।

### ৩.৫.৩ Learner filtering

প্রথমে candidate তৈরি করা যায় shared graph থেকে। কিন্তু learner-private evidence ফেরত দেওয়ার আগে access rule প্রয়োগ করতে হবে।

```text
Candidate episode
      |
      v
Episode owner?
      |
      +---- current learner ----> eligible
      |
      +---- other learner ------> only approved anonymized aggregate
      |
      +---- unknown ------------> reject
```

Cross-learner evidence কখনোই raw personal episode হিসেবে ফেরত দেওয়া যাবে না। Cohort-level pattern ব্যবহার করলে privacy এবং consent policy মানতে হবে।

## ৩.৬ Retrieval diversity

Top 10 result একই concept-এর ১০টি প্রায়-একই episode হতে পারে। এতে evidence diversity কমে।

MMR (Maximal Marginal Relevance) দিয়ে relevance এবং diversity balance করা যায়:

\[
MMR(e)=\lambda Rel(e,q)-(1-\lambda)\max_{e'\in S}Sim(e,e')
\]

প্রতিবার সবচেয়ে বেশি MMR score-এর candidate বেছে নেওয়া হয়।

- `Rel` = query relevance;
- `Sim` = আগে নির্বাচিত evidence-এর সঙ্গে similarity;
- `λ` = relevance বনাম diversity-এর ভারসাম্য।

শিক্ষামূলক retrieval-এ diversity মানে আলাদা ধরনের evidence: আগের ভুল, সফল correction, prerequisite gap, transfer success।

## ৩.৭ Memory consolidation

প্রতিটি event স্থায়ীভাবে raw form-এ রাখা ব্যয়বহুল হতে পারে। কিন্তু পুরোনো evidence মুছে ফেলাও বিপজ্জনক। তাই তিন স্তর:

1. Raw event: immutable, retention policy অনুযায়ী সংরক্ষিত।
2. Episode: queryable summary, event ID-তে link থাকবে।
3. Concept summary: বহু episode-এর compact aggregate।

কোন episode summary-তে রাখা হবে তা utility দিয়ে নির্ধারণ করা যায়।

একটি প্রাথমিক utility score:

\[
U(e)=aR(e)+bI(e)+cN(e)+dT(e)-gD(e)
\]

যেখানে:

- `R` = ভবিষ্যৎ query-তে retrieval frequency;
- `I` = instructional importance;
- `N` = novelty;
- `T` = transfer বা learning outcome evidence;
- `D` = redundancy।

সব feature normalize করতে হবে। `a,b,c,d,g` validation data দিয়ে tune করতে হবে।

### Consolidation procedure

```text
প্রতি consolidation interval:
       |
       v
নতুন event ও episode সংগ্রহ
       |
       v
Duplicate / near-duplicate শনাক্ত
       |
       v
Concept ও misconception summary update
       |
       v
Belief state recompute / calibrate
       |
       v
Retrieval utility হিসাব
       |
       +---- high utility ---> retain / strengthen index
       |
       +---- medium utility -> compress, provenance রাখো
       |
       +---- low utility ----> cold archive / policy-based expiry
       |
       v
Graph integrity check
       |
       v
Consolidation complete
```

**সতর্কতা:** Low utility মানেই evidence delete নয়। ভুলে যাওয়ার ব্যবস্থা এবং privacy deletion আলাদা বিষয়। Legal/privacy deletion request এলে policy অনুযায়ী মূল record এবং derivative index-ও মুছতে হবে।

## ৩.৮ Intervention selection

Retrieval-এর কাজ হলো evidence খুঁজে দেওয়া। Tutor policy-এর কাজ হলো পরের teaching action বেছে নেওয়া। এই দুই কাজ আলাদা রাখতে হবে।

Action set:

\[
A=\{hint,\ socratic,\ worked\ example,\ prerequisite\ review,\ practice,\ advance\}
\]

প্রতিটি action-এর জন্য utility estimate:

\[
Q(u,c,a)=\mathbb{E}[\Delta M_c\mid u,c,a]
-\eta Cost(a)-\rho Risk(a)
\]

যেখানে:

- `ΔM_c` = mastery improvement-এর প্রত্যাশিত পরিবর্তন;
- `Cost` = সময় বা cognitive effort;
- `Risk` = ভুল ধারণা শক্তিশালী করা বা learner-কে অতিরিক্ত চাপ দেওয়ার ঝুঁকি;
- `η, ρ` = trade-off coefficient।

প্রথম implementation-এ rule-based policy ব্যবহার করা যায়। পর্যাপ্ত data হলে contextual bandit পরীক্ষা করা যায়।

### Simple rule policy

```text
Target concept belief
       |
       v
Mastery probability কম?
       |
   +---+---+
   |       |
  হ্যাঁ     না
   |       |
   v       v
Prerequisite  Mastery high?
check         |
   |       +--+--+
   v       |     |
Misconception  হ্যাঁ  না
strong?        |     |
   |           v     v
 +--+--+      Advance Practice
 |     |
হ্যাঁ  না
 |     |
 v     v
Worked  Socratic
example prompt
```

এই rule কেবল baseline। এটি optimal teaching policy প্রমাণ করে না।

## ৩.৯ Intervention outcome update

Action নেওয়ার পরে learner-এর response আসবে। আগে এবং পরে belief তুলনা করা যায়:

\[
\Delta p_c=p_{after}(c)-p_{before}(c)
\]

কিন্তু একটি response-এর পরেই causal effect বলা যাবে না। Learner নিজে practice করেছে, অন্য resource ব্যবহার করেছে, বা প্রশ্ন সহজ ছিল—এসব confounder হতে পারে।

তাই procedural memory-তে রাখুন:

- action;
- action-এর আগে state;
- action-এর পরে evidence;
- task difficulty;
- delay;
- transfer test;
- confidence interval বা uncertainty।

পরবর্তীতে randomized বা carefully controlled evaluation দিয়ে action effect estimate করতে হবে।

---

## ৪. End-to-end algorithm

### Algorithm A: Online memory update

```text
INPUT: learner interaction x_t

1. Validate event and learner identity.
2. Append immutable event to event ledger.
3. Detect concept, task and prerequisite references.
4. Decide whether an episode boundary occurred.
5. If boundary occurred:
      a. Build episode from linked events.
      b. Extract candidate misconception and strategy evidence.
      c. Add episode to episodic index.
      d. Link episode to typed curriculum graph.
6. For each affected concept:
      a. Predict belief after time decay.
      b. Update mastery posterior from observation.
      c. Update misconception posterior.
      d. Store uncertainty and provenance.
7. Return updated learner state.
```

### Algorithm B: Query and retrieval

```text
INPUT: learner u, current task q, target concepts C

1. Build query from task, concept IDs and current learner state.
2. Retrieve candidates using BM25.
3. Retrieve candidates using dense vector search.
4. Seed graph nodes and run PPR.
5. Merge candidate IDs.
6. Remove future episodes and unauthorized learner records.
7. Compute normalized ranking features.
8. Rank with learned or baseline ranker.
9. Apply MMR diversity selection.
10. Pack evidence under token budget.
11. Return evidence IDs, scores and provenance.
```

### Algorithm C: Teaching decision

```text
INPUT: belief state, retrieved evidence, current task

1. Identify target concept and prerequisite concepts.
2. Check mastery probability and uncertainty.
3. Check active misconception hypotheses.
4. Generate safe candidate actions.
5. Estimate expected learning benefit and cost for each action.
6. Reject actions unsupported by evidence.
7. Select highest-utility action, or ask a diagnostic question
   if uncertainty is too high.
8. Record action and its evidence.
9. Observe learner response.
10. Update belief and procedural memory.
```

### Algorithm D: Consolidation

```text
INPUT: event store, episode store, graph, belief states

1. Select new and recently accessed episodes.
2. Merge only verified duplicates.
3. Recompute concept and misconception summaries.
4. Recalculate retrieval utility and edge statistics.
5. Compress redundant episode text but retain event provenance.
6. Archive low-utility episodes according to retention policy.
7. Validate graph references and learner access rules.
8. Save a versioned consolidation snapshot.
```

---

## ৫. কোন data structure লাগবে?

একটি relational database এবং vector index দিয়ে শুরু করা যায়। শুরুতেই graph database বাধ্যতামূলক নয়।

প্রস্তাবিত logical tables/collections:

| Store | Main fields |
|---|---|
| `events` | event_id, learner_id, time, task_id, observation, source |
| `episodes` | episode_id, learner_id, event_ids, concepts, summary, embedding |
| `concepts` | concept_id, title, description, curriculum metadata |
| `concept_edges` | source, target, relation_type, weight, provenance |
| `learner_beliefs` | learner_id, concept_id, mastery_p, uncertainty, updated_at |
| `misconception_beliefs` | learner_id, misconception_id, probability, evidence_ids |
| `interventions` | action_id, learner_id, concept_id, action, evidence_ids |
| `intervention_outcomes` | action_id, outcome, post_evidence, measured_at |

### Privacy boundary

```text
PRIVATE PER-LEARNER DATA
  events, episodes, belief states, intervention history
                  |
                  | controlled aggregation only
                  v
SHARED CURRICULUM DATA
  concept definitions, prerequisite edges,
  anonymized validated aggregate statistics
```

Shared curriculum graph-এ learner-এর ব্যক্তিগত episode সরাসরি প্রকাশ করা যাবে না।

---

## ৬. কোন algorithm কোথায় ব্যবহার হবে?

| কাজ | প্রথম baseline | পরের উন্নত পদ্ধতি |
|---|---|---|
| Episode boundary | rule-based segmentation | learned boundary detector |
| Text retrieval | BM25 | tuned lexical ranker |
| Semantic retrieval | sentence embedding + ANN | domain-adapted embedding |
| Graph retrieval | PPR | typed / relation-aware propagation |
| Candidate fusion | normalized weighted score | LambdaMART / learning-to-rank |
| Diversity | MMR | constrained evidence selection |
| Mastery belief | Bayesian update | BKT / DKT / AKT comparison |
| Misconception | Bayesian hypothesis score | multi-label classifier + calibrated confidence |
| Forgetting | exponential decay | learner/concept-specific hazard model |
| Intervention | rule policy | contextual bandit, পরে causal evaluation |
| Consolidation | utility threshold | learned retention policy |

একসঙ্গে সব advanced model বানাবেন না। এতে কোন অংশ কাজ করছে তা বোঝা কঠিন হবে।

---

## ৭. Training এবং learning কোথায় হবে?

EviLearn-Mem-এর সব অংশ neural network হবে না। কিছু অংশ deterministic algorithm, কিছু statistical model, কিছু trainable model।

```text
                DATA
                  |
      +-----------+-----------+
      |           |           |
      v           v           v
  BELIEF MODEL  RANKER     MISCONCEPTION
  training     training    classifier
      |           |           |
      +-----------+-----------+
                  |
                  v
            VALIDATION
                  |
                  v
         CALIBRATION + TEST
```

### ৭.১ Belief model

Bayesian Knowledge Tracing (BKT) baseline হিসেবে পরীক্ষা করুন। BKT-তে সাধারণত থাকে:

- initial knowledge probability;
- learning transition probability;
- slip probability;
- guess probability।

প্রতি concept-এর জন্য এই parameter fit করা যায়। EviLearn-এর আলাদা evidence type থাকলে extended BKT বা logistic observation model পরীক্ষা করা যায়।

### ৭.২ Retrieval ranker

প্রতিটি query-এর candidate episode-এর জন্য independent relevance label দরকার। Labeler-কে ranker-এর score দেখানো যাবে না।

Training example:

```text
(query, candidate episode, relevance grade)
```

Relevance grade 0–3 হতে পারে:

- 0: অপ্রাসঙ্গিক;
- 1: একই broad topic;
- 2: একই concept বা prerequisite-এর জন্য উপকারী;
- 3: একই misconception বা একই learning obstacle-এর সরাসরি evidence।

Human annotation-এর agreement মাপুন। Disagreement resolve করার নিয়ম আগে নির্ধারণ করুন।

### ৭.৩ Misconception classifier

Input:

- learner-এর answer;
- solution steps;
- explanation;
- target concept;
- item difficulty;
- previous misconception evidence।

Output:

- candidate misconception ID;
- probability;
- supporting evidence span;
- alternative explanation।

LLM ব্যবহার করলে structured output এবং source span বাধ্যতামূলক করুন। LLM output-কে ground truth ধরবেন না।

---

## ৮. Evaluation: সত্যিই ভালো কি না কীভাবে জানব?

শুধু AUC বাড়লেই memory system ভালো হয়েছে বলা যাবে না। চারটি আলাদা প্রশ্ন পরীক্ষা করতে হবে।

### RQ1 — সঠিক evidence কি খুঁজে পায়?

Metrics:

- NDCG@K;
- Recall@K;
- MRR;
- evidence precision;
- misconception retrieval recall।

### RQ2 — learner belief কি সঠিক এবং calibrated?

Metrics:

- AUC;
- log loss;
- Brier score;
- Expected Calibration Error (ECE);
- concept-level mastery prediction।

Brier score:

\[
BS=\frac{1}{N}\sum_{i=1}^{N}(p_i-y_i)^2
\]

কম Brier score ভালো। এটি probability prediction-এর error মাপে।

### RQ3 — teaching action কি কাজে লাগে?

Metrics:

- delayed post-test gain;
- transfer performance;
- misconception correction rate;
- time-to-mastery;
- unnecessary hint rate;
- learner effort / completion।

এখানে synthetic learning-gain proxy-কে বাস্তব learning gain বলা যাবে না। Human learner study প্রয়োজন।

### RQ4 — memory কি দীর্ঘ সময় ঠিক থাকে?

Metrics:

- old-episode Recall@K;
- storage growth;
- retrieval latency;
- provenance completeness;
- stale belief error;
- deletion correctness।

## ৮.১ Baselines

কমপক্ষে তুলনা করুন:

1. BM25 retrieval;
2. dense retrieval;
3. HippoRAG-Edu reproduction;
4. graph PPR without belief memory;
5. BKT / AKT / DKT knowledge tracing;
6. EviLearn-Mem full model।

সব system একই learner split, query, evidence budget এবং evaluation label ব্যবহার করবে।

## ৮.২ Ablation study

একটি component বাদ দিয়ে performance কত কমে তা মাপুন।

| Variant | কী বাদ যাবে | কী বোঝা যাবে |
|---|---|---|
| Full | কিছুই নয় | পূর্ণ ফল |
| No graph | graph retrieval | graph-এর অবদান |
| No lexical | BM25 | exact term-এর অবদান |
| No belief | learner belief | state estimate-এর অবদান |
| No misconception | misconception memory | repeated-error handling |
| No diversity | MMR | evidence diversity |
| No consolidation | maintenance | long-term memory effect |
| No procedural | intervention history | action feedback-এর অবদান |

## ৮.৩ Leakage প্রতিরোধ

এটি সবচেয়ে গুরুত্বপূর্ণ।

```text
TIME t                         FUTURE
  |                              |
  v                              v
Available events             Hidden target
  |                              |
  +----> memory build            |
  |                              |
  +----> retrieve                |
  |                              |
  +----> predict ----------------+

Future answer কখনোই query, feature, graph বা summary-তে যাবে না।
```

- Chronological split ব্যবহার করুন।
- Learner-disjoint split আলাদাভাবে রিপোর্ট করুন।
- Test target দিয়ে misconception label বা belief update করবেন না।
- Duplicate episode train ও test দুই জায়গায় রাখবেন না।
- Retrieval relevance label ranker feature-এর অনুলিপি হবে না।

---

## ৯. Research hypotheses

এগুলো ফল নয়। এগুলো পরীক্ষা করার দাবি।

- **H1:** Hybrid retrieval, graph-only retrieval-এর তুলনায় বেশি robust হবে।
- **H2:** Explicit uncertainty রাখলে overconfident mastery claim কমবে।
- **H3:** Misconception memory repeated-error evidence ভালোভাবে উদ্ধার করবে।
- **H4:** Procedural memory intervention selection-কে উন্নত করতে পারে।
- **H5:** Utility-based consolidation পুরোনো গুরুত্বপূর্ণ evidence ধরে রেখে storage নিয়ন্ত্রণ করতে পারে।

প্রতিটি hypothesis-এর জন্য primary metric আগে নির্ধারণ করুন। ফল দেখে metric বদলাবেন না।

---

## ১০. Implementation roadmap

### Phase 1 — Reproducible baseline

- HippoRAG-Edu paper-এর configuration পুনরায় তৈরি;
- BM25, dense, PPR baseline;
- fixed dataset split;
- retrieval ও prediction metric।

**Exit condition:** baseline একই input-এ repeatable result দেয়।

### Phase 2 — Belief memory

- event ledger;
- concept-level Bayesian update;
- uncertainty এবং evidence provenance;
- BKT comparison।

**Exit condition:** belief model calibration report তৈরি হয়।

### Phase 3 — Typed curriculum graph এবং hybrid retrieval

- relation types;
- BM25 + dense + PPR candidate union;
- ranker;
- MMR diversity।

**Exit condition:** independent relevance labels-এ retrieval gain দেখা যায়।

### Phase 4 — Misconception memory

- misconception taxonomy;
- candidate extraction;
- provisional/confirmed/rejected state;
- repeated pattern evaluation।

**Exit condition:** repeated misconception recall ও false-positive report তৈরি হয়।

### Phase 5 — Procedural memory এবং tutor policy

- intervention log;
- rule-based action baseline;
- post-action evidence update;
- transfer test।

**Exit condition:** controlled evaluation ছাড়া causal claim করা হবে না।

### Phase 6 — Consolidation

- utility score;
- duplicate detection;
- summary refresh;
- archive policy;
- graph integrity।

**Exit condition:** দীর্ঘ সময়ের retrieval এবং storage trade-off মাপা হয়।

---

## ১১. Complexity এবং engineering trade-off

ধরি:

- `N` = episode সংখ্যা;
- `E` = graph edge সংখ্যা;
- `d` = embedding dimension;
- `K` = PPR iteration সংখ্যা;
- `C` = retrieval candidate সংখ্যা।

আনুমানিক খরচ:

| Operation | আনুমানিক খরচ |
|---|---|
| Event append | database index অনুযায়ী প্রায় O(log N) |
| Dense vector search | exact search O(Nd); ANN index ব্যবহার করলে সাধারণত কম |
| BM25 search | inverted index-এর posting list-এর ওপর নির্ভরশীল |
| Sparse PPR | O(K E) |
| Candidate rerank | O(C) যদি feature সংখ্যা স্থির থাকে |
| MMR naive selection | নির্বাচিত K ও candidate C অনুযায়ী প্রায় O(KC) |
| Full graph scan consolidation | O(N+E), sorting থাকলে অতিরিক্ত log factor |

এগুলো asymptotic guide। বাস্তব latency database, index, hardware, cache এবং data distribution-এর ওপর নির্ভর করে। Benchmark ছাড়া latency দাবি করা যাবে না।

---

## ১২. কোন জিনিস এখনই বানাতে হবে, কোনটি পরে?

প্রথম prototype-এ এই অংশগুলো যথেষ্ট:

```text
1. Event ledger
2. Episode segmentation
3. Concept graph with typed edges
4. Bayesian belief update
5. BM25 + dense + PPR retrieval
6. Simple learned / weighted reranker
7. Evidence provenance
8. Rule-based teaching policy
9. Basic consolidation
10. Leakage-safe evaluation
```

পরে যোগ করুন:

- learned episode segmentation;
- advanced misconception classifier;
- contextual bandit;
- learned retention policy;
- multimodal sensor input;
- causal intervention analysis।

শুরুতেই camera, microphone বা emotion recognition যোগ করার প্রয়োজন নেই। এগুলো privacy ও measurement error বাড়ায়। Interaction log দিয়েই প্রথম research question পরীক্ষা করা সম্ভব।

---

## ১৩. সবচেয়ে গুরুত্বপূর্ণ design decisions

1. **Raw evidence overwrite করবেন না।** Belief বদলাতে পারে; event history বদলাবে না।
2. **একটি ভুলকে misconception ধরে নেবেন না।** Hypothesis ও confirmation আলাদা রাখুন।
3. **Graph edge typed হতে হবে।** `prerequisite_of` এবং `related_to` এক নয়।
4. **Graph retrieval-কে একমাত্র retrieval করবেন না।** Lexical এবং dense route রাখুন।
5. **Mastery probability-এর সঙ্গে uncertainty রাখুন।** 0.8 probability মানেই নিশ্চিত mastery নয়।
6. **Teaching action এবং retrieval আলাদা module হবে।** ভালো evidence পেলেই ভালো teaching action নিশ্চিত হয় না।
7. **Consolidation provenance মুছবে না।** Summary থেকে মূল evidence-এ ফেরত যাওয়ার পথ থাকতে হবে।
8. **Real learner evaluation ছাড়া learning gain দাবি করবেন না।** Synthetic test শুধু mechanism যাচাই করতে পারে।

## ১৪. শেষ architecture: এক নজরে

```text
                         LEARNER
                            |
                            v
                    +---------------+
                    | EVENT LEDGER  |
                    | raw evidence  |
                    +---------------+
                            |
                            v
                    +---------------+
                    | EPISODE BUILDER|
                    +---------------+
                            |
          +-----------------+------------------+
          |                 |                  |
          v                 v                  v
   +-------------+  +---------------+  +----------------+
   | EPISODIC    |  | CURRICULUM    |  | BELIEF STATE   |
   | MEMORY      |  | GRAPH         |  | MASTERY +      |
   | episodes    |  | prerequisites |  | uncertainty    |
   +-------------+  +---------------+  +----------------+
          |                 |                  |
          +-----------------+------------------+
                            |
                            v
                  +-------------------+
                  | HYBRID RETRIEVAL  |
                  | BM25 + DENSE +    |
                  | GRAPH PPR         |
                  +-------------------+
                            |
                            v
                  +-------------------+
                  | EVIDENCE RANKER   |
                  | relevance +       |
                  | diversity +       |
                  | provenance        |
                  +-------------------+
                            |
                            v
                  +-------------------+
                  | INSTRUCTION POLICY|
                  | action utility    |
                  +-------------------+
                            |
                            v
                  +-------------------+
                  | LEARNER RESPONSE  |
                  +-------------------+
                            |
                            v
                  +-------------------+
                  | PROCEDURAL MEMORY |
                  | action + outcome  |
                  +-------------------+
                            |
                            v
                  +-------------------+
                  | CONSOLIDATION     |
                  | retain / compress |
                  | / archive         |
                  +-------------------+
                            |
                            +------> পরবর্তী interaction
```

## ১৫. সংক্ষিপ্ত সিদ্ধান্ত

EviLearn-Mem-এর মূল novelty শুধু graph বা embedding নয়। মূল নকশা হলো **evidence, learner belief, curriculum structure এবং intervention outcome-কে আলাদা memory object হিসেবে রাখা, তারপর retrieval ও teaching decision-এর সময় সেগুলো একত্র করা।**

সবচেয়ে বাস্তবসম্মত গবেষণা অবদান হতে পারে:

1. uncertainty-aware learner belief memory;
2. misconception-aware hybrid episodic retrieval;
3. evidence provenance-সহ intervention feedback memory।

এই তিনটি অংশ আলাদা করে evaluate করুন। যদি এগুলো HippoRAG-Edu-এর তুলনায় independent learner data-তে retrieval, calibration এবং learning outcome উন্নত করে, তখনই শক্তিশালী improvement claim করা যাবে।

---

## References and starting points

- Zhang, S. (2026). *HippoRAG-Edu: dual-timescale multimodal memory graphs for evidence-grounded and calibrated intelligent tutoring*. Journal of King Saud University Computer and Information Sciences. https://doi.org/10.1007/s44443-026-01576-8
- Piech, C. et al. (2015). *Deep Knowledge Tracing*. NeurIPS. https://doi.org/10.5555/2969239.2969296
- Ghosh, A., Heffernan, N., & Lan, A. S. (2020). *Context-aware attentive knowledge tracing*. ACM SIGKDD. https://doi.org/10.1145/3394486.3403282
- Liu, Z. et al. (2023). *simpleKT: A simple but tough-to-beat baseline for knowledge tracing*. ICLR. https://openreview.net/forum?id=9HiGqC9C-KA
- Gutiérrez, B. J. et al. (2024). *HippoRAG: Neurobiologically inspired long-term memory for large language models*. NeurIPS. https://doi.org/10.52202/079017-1902
- Robertson, S. & Zaragoza, H. (2009). *The probabilistic relevance framework: BM25 and beyond*. Foundations and Trends in Information Retrieval. https://doi.org/10.1561/1500000019

**Citation note:** The HippoRAG-Edu paper is the direct source for its own method and reported results. EviLearn-Mem equations and design choices above are proposed extensions, not equations copied from that paper or established experimental findings.
