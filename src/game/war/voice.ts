// How rulers write to each other before, and after, their armies meet. A manner of writing comes from who somebody is. What
// is claimed comes from what the war is about. Nothing here may say more about the war than its own records do.
export type Tone = 'smooth' | 'blunt' | 'pious' | 'dry' | 'grand' | 'mad' | 'plain';
/** What the one who writes knows. */
export interface Case {
  me: string;
  you: string;
  mine: string;
  yours: string;
  /** What is fought over, if it is a thing. */ good?: string;
}
type Say = (c: Case) => string;

export const GREETS: Record<Tone, Say[]> = {
  smooth: [
    c => `To ${c.you}, after whose health this court asks every morning`,
    c => `To our dear neighbour ${c.you}, with admiration for so much of what you do`,
  ],
  blunt: [c => `${c.you}`, c => `To ${c.you}. You know who this is`],
  pious: [
    c => `To ${c.you}, under the same heaven, which is watching us both`,
    c => `Peace upon ${c.you}, for as long as it lasts`,
  ],
  dry: [c => `To ${c.you}. This will be short`, c => `To ${c.you}, in the matter of ${c.yours}`],
  grand: [
    c => `${c.me}, who rules ${c.mine} and whatever comes next, to ${c.you}`,
    c => `To ${c.you}, who will one day be proud of having been addressed by ${c.me}`,
  ],
  mad: [
    c => `To ${c.you}, and to the one who stands behind you and reads along`,
    c => `${c.you}! ${c.you}! I have written your name until it stopped meaning anything`,
  ],
  plain: [c => `To ${c.you} of ${c.yours}`, c => `From ${c.me} of ${c.mine} to ${c.you}`],
};
/** What the war is said to be about, by the one who begins it. */
export const CLAIMS: Record<string, Say[]> = {
  reclaim: [
    () => 'I have an old map here, and you have what is on it',
    c => `There are villages in ${c.yours} where they still count in our years. I am coming to do the counting`,
    () => 'You are living in our house. We have been patient about it, and now we would like to come in',
  ],
  faith: [
    () => 'I am told how your people pray, and I have not slept well since',
    c => `There is an error in the temples of ${c.yours}. It can be corrected from inside or from outside`,
    () => 'I bear you no grudge. It is your soul that I am worried about, and I am bringing people who can help',
  ],
  revenge: [
    () => 'You will remember what was done. If you do not, that is a second reason',
    () => 'We have counted our dead again, and arrived at the same number',
    c => `Everybody in ${c.mine} over a certain age has asked me the same question, and I am tired of not having an answer`,
  ],
  riches: [
    c => `${c.yours} has more than it can use. I have thought about the difference`,
    () => 'You have been lucky with your soil. Luck should go round',
  ],
  goods: [
    c => `There is ${c.good ?? 'something'} in ${c.yours}, and need of it in ${c.mine}. Put like that, it is hardly a quarrel at all`,
    c => `Let us not pretend that it is about honour. It is about ${c.good ?? 'what you have'}`,
    c => `You are sitting on ${c.good ?? 'something that we need'}. I must ask you to stand up`,
  ],
  land: [
    c => `${c.yours} lies where ${c.mine} would like to go`,
    () => 'I could give you a reason. We would both know that I had to look for it',
    () => 'The border between us has always seemed to me like a sentence that somebody forgot to finish',
  ],
  curse: [
    () => 'I woke up and hated you. I have asked everybody here why, and they hate you too',
    () => 'I cannot tell you what you have done. I only know that it cannot be forgiven',
  ],
  omen: [
    () => 'The sky has said something about you. I am only passing it on',
    () => 'You will have seen it too, above your own roof. You know what it means as well as I do',
  ],
  independence: [
    () => 'We have stopped sending what we used to send. You are getting this instead',
    c => `You will find that ${c.mine} is not on your list any more. Please correct the list`,
    () => 'We have been one country until now. We would like to tell you what that was like',
  ],
  succession: [
    () => 'There is one crown, and there are two of us. I have tried to see it from your side, and from there it looks the same',
    () => 'You are sitting in a chair that was promised to me. I do not ask who promised it to you',
    () => 'We were both at that deathbed. You heard what I heard',
  ],
  league: [
    () => 'There are several of us now. We have little in common, apart from you',
    c => `Every realm that borders ${c.yours} has had the same bad dream. We have compared notes`,
  ],
};
export const ANY_CLAIM: Say[] = [() => 'You will have heard by now that we are coming'];

/** How the first letter ends. */
export const THREATS: Record<Tone, Say[]> = {
  smooth: [
    c => `It would pain me to see such good roads as those of ${c.yours} used in the wrong direction. I remain your friend, ${c.me}`,
    c => `Whatever happens now, let it never be said that ${c.me} was not polite about it`,
  ],
  blunt: [c => `Open the gate or do not. ${c.me}`, c => `I am better at the next part than at letters. ${c.me}`],
  pious: [
    c => `Pray for a clear answer. I had one. ${c.me}`,
    c => `I will light a candle for you on the way. ${c.me}, a servant`,
  ],
  dry: [
    c => `An account of the costs will follow. ${c.me}`,
    c => `I have had it worked out, and it is cheaper for both of us if you give in by spring. ${c.me}`,
  ],
  grand: [
    c => `Historians will want to know what you answered. Take your time. ${c.me}`,
    c => `You may keep this letter. It will be worth something. ${c.me}`,
  ],
  mad: [
    c => `The horses agree with me. All of them. ${c.me}`,
    c => `Do not write back, I know what you will say, I have already answered it. ${c.me}`,
  ],
  plain: [c => `I would rather it had gone differently. ${c.me}`, c => `The army left this morning. ${c.me}`, c => `Send your old people to the hills. I mean that kindly. ${c.me}`, c => `If there is another way, I have not been told of it. ${c.me}`],
};
/** What the one who is attacked writes back. */
export const REPLIES: Record<Tone, Say[]> = {
  smooth: [
    c => `What a pleasure to hear from you. Your letter has been read aloud at dinner, twice. Do come. We will try to receive you as you deserve. ${c.me}`,
    c => `We are touched that ${c.yours} thinks of us so often. I have asked my generals to think of you as well. ${c.me}`,
  ],
  blunt: [c => `Come and try. ${c.me}`, c => `No. ${c.me}`, c => `Bring shovels. ${c.me}`],
  pious: [
    c => `I have laid your letter on the altar, and nothing happened to the altar. I take that as an answer. ${c.me}`,
    c => `Heaven has heard you. It has heard us too, and we were here first. ${c.me}`,
  ],
  dry: [
    c => `Received. Your messenger has been given soup, for which no charge is made. Everything else will be charged. ${c.me}`,
    c => `I have corrected your letter and send it back. There were four mistakes in it. The army is the fifth. ${c.me}`,
  ],
  grand: [
    c => `I had been wondering what my reign was still missing. ${c.me}`,
    c => `They will name the battlefield after me. You may choose the field. ${c.me}`,
  ],
  mad: [
    c => `I had your letter boiled, and it confessed. ${c.me}`,
    c => `At last. I was beginning to think that I had made you up. ${c.me}`,
  ],
  plain: [
    c => `There are people living here. I ask you to think about that on the road, since you did not before. ${c.me}`,
    c => `We did not want this. We will be there all the same. ${c.me}`,
    c => `This was going to be a reign of bridges. ${c.me}`,
    c => `You will find us where we have always been. ${c.me}`,
    c => `My people ask me whether you are serious. I have told them to bring in the harvest early. ${c.me}`,
    c => `I have read it to the council. Nobody said anything for a while, and then somebody went to fetch the maps. ${c.me}`,
  ],
};
/** What a reply says about the claim, before anything else. */
export const ANSWERS: Record<string, Say[]> = {
  reclaim: [() => 'Our map is newer', () => 'Everything belonged to somebody once'],
  faith: [() => 'My soul is well, thank you', () => 'We had not known that heaven needs the infantry'],
  revenge: [() => 'We have a list of dead as well', () => 'I had hoped that one of us would have forgotten'],
  riches: [() => 'We worked for it', () => 'You could have asked what we do to the soil'],
  goods: [c => `We would have sold you ${c.good ?? 'some'}`, () => 'There are markets here. You could have come to one of those'],
  land: [() => 'Thank you for not inventing a reason', () => 'You have a country already'],
  independence: [() => 'You are tired and somebody has talked to you', () => 'We have noticed. The clerk who keeps the list was very upset'],
  succession: [() => 'I heard something else at that deathbed', () => 'It is a comfortable chair, and I am in it'],
  league: [() => 'So many of you, for one of me', () => 'I give your friendship until the first winter'],
};
/** The letter that ends it, by the one who has won. `all` when nothing is left of the other realm. */
export const VICTORS: Record<Tone, { some: Say[]; all: Say[] }> = {
  smooth: {
    some: [c => `You have been a most generous neighbour, in the end. Let us never speak of it again, except on the anniversary. ${c.me}`],
    all: [c => `The people of ${c.yours} are asked to go on as if nothing had happened. Only the taxes have a new address. ${c.me}`],
  },
  blunt: { some: [c => `Told you. ${c.me}`, c => `Sign it. ${c.me}`], all: [c => `${c.yours} is mine. Go home. ${c.me}`] },
  pious: {
    some: [c => `It was not I who won. I only happened to be standing in front. ${c.me}`],
    all: [c => `Heaven has given ${c.yours} into my hand. I did ask for it. ${c.me}`],
  },
  dry: {
    some: [c => `You may keep the hills. We have looked at them, and they cost more than they bring. ${c.me}`, c => `Enclosed you will find the treaty, a pen, and the bill for the pen. ${c.me}`],
    all: [c => `For the files: ${c.yours} is closed. ${c.me}`, c => `${c.yours} ends today. Market days stay as they are. ${c.me}`],
  },
  grand: {
    some: [c => `You were a worthy opponent. I say this so that the songs come out better. ${c.me}`],
    all: [c => `There was a country called ${c.yours}. I have ordered that it be remembered as large. ${c.me}`],
  },
  mad: {
    some: [c => `The voices have stopped. I miss them. When can we begin again? ${c.me}`],
    all: [c => `I have it now and I cannot find what I was looking for in it. ${c.me}`],
  },
  plain: {
    some: [c => `It is over. Let us see to it that our children find this boring. ${c.me}`, c => `Your prisoners can go home. Please send ours. ${c.me}`],
    all: [c => `To whoever reads this in ${c.yours}: the soldiers have orders not to take anything. Tell me when they do. ${c.me}`, c => `Nobody in ${c.yours} has to leave. Nobody has to cheer either. ${c.me}`],
  },
};
export const LOSERS: Record<Tone, Say[]> = {
  smooth: [c => `You were a patient guest, and I hope that you have packed everything. ${c.me}`, c => `I congratulate you, and I hope that you will soon be in a position to learn how this feels. ${c.me}`],
  blunt: [c => `Signed. ${c.me}`, c => `This time. ${c.me}`],
  pious: [c => `It was taken from us, so it can be given back. Not by you, I know. ${c.me}`, c => `We must have done something. We will find out what, and then we will pray, and then we will see. ${c.me}`],
  dry: [c => `I have had the difference worked out between what you asked for and what you got. It is small. ${c.me}`, c => `Signed in the three places marked. The fourth was a mistake of yours, and I have not pointed it out until now. ${c.me}`],
  grand: [c => `You have beaten my generals. I was never there. ${c.me}`, c => `Remember that it took you all this time. ${c.me}`],
  mad: [c => `You have won the country that you can see. ${c.me}`],
  plain: [
    c => `I have signed it. I would ask you not to hold a parade on the road past the cemetery. ${c.me}`,
    c => `You have what you came for. I hope that it is what you thought. ${c.me}`,
  ],
};
export const DRAWN: Record<Tone, Say[]> = {
  smooth: [c => `Shall we agree that we both won? I have already had it announced here. ${c.me}`],
  blunt: [c => `Enough. ${c.me}`],
  pious: [c => `Heaven seems to have been looking elsewhere. Let us stop before it looks back. ${c.me}`],
  dry: [c => `I have added it up. We have both paid for something that neither of us got. I propose that we stop paying. ${c.me}`],
  grand: [c => `I could have won. I have decided to be remembered for not doing so. ${c.me}`],
  mad: [c => `I have forgotten what it was about. Have you kept my first letter? ${c.me}`],
  plain: [c => `My soldiers want to go home. I believe yours do too. ${c.me}`],
};
/** What a soldier writes home. `far` when they stand on the other side of the border, `back` when it goes the other way. */
export const FRONT = {
  far: [
    'We are on their side of the border now. The houses look like ours, only somebody has left them in a hurry',
    'We are in their country. Nobody here waves',
  ],
  back: ['We have gone back again. The officers have another word for it', 'We are nearer to home than we were in spring, which is not good news'],
  still: [
    'We sit here and they sit there. In the evening we can hear them sing, and they are not bad',
    'Nothing has moved since I last wrote, neither they nor we nor the rain',
  ],
  hungry: ['There is less in the pot every week. Do not send anything, it does not arrive', 'We have eaten the last mule. It had a name'],
  why: [
    'Nobody here can say what it is about. The sergeant says that is not our department',
    'They read us the reason again on the first day of the month. It has got longer',
  ],
  end: [
    'Do not sell my tools',
    'Tell the little one that I have seen a mountain',
    'I still have the scarf',
    'Leave the lamp in the window anyway, I like to think of it',
    'If the roof leaks, ask my brother, and do not let him talk',
  ],
};
