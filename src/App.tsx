import Layout from './components/Layout';
import { useRoute } from './router';
import { AppStoreProvider } from './store/AppStore';
import Home from './pages/Home';
import Field from './pages/Field';
import Gear from './pages/Gear';
import Profile from './pages/Profile';
import Sheets from './pages/Sheets';
import { Explore, ScenarioDetail, ScenariosPage } from './pages/Scenarios';
import { Composition, Learn, NotFound, Roadmap, SonyMap, SourcesPage } from './pages/Misc';
import UpdatePrompt from './components/UpdatePrompt';
import ExposureLab from './pages/ExposureLab';
import LensLab from './pages/LensLab';

function Routes() {
  const route = useRoute();
  const [a, b] = route.parts;
  let page;
  switch (a) {
    case undefined: page = <Home />; break;
    case 'field': page = <Field key={route.query.toString()} route={route} />; break;
    case 'scenarios': page = <ScenariosPage key={route.query.toString()} route={route} />; break;
    case 'scenario': page = <ScenarioDetail key={b} id={b ?? ''} />; break;
    case 'sheets': page = <Sheets />; break;
    case 'explore': page = <Explore />; break;
    case 'gear': page = <Gear />; break;
    case 'profile': page = <Profile route={route} />; break;
    case 'learn': page = <Learn />; break;
    case 'lab': page = <ExposureLab />; break;
    case 'lenses': page = <LensLab />; break;
    case 'sony': page = <SonyMap />; break;
    case 'composition': page = <Composition />; break;
    case 'sources': page = <SourcesPage />; break;
    case 'roadmap': page = <Roadmap />; break;
    default: page = <NotFound />;
  }
  return <Layout path={route.path}>{page}</Layout>;
}

export default function App() {
  return (
    <AppStoreProvider>
      <Routes />
      <UpdatePrompt />
    </AppStoreProvider>
  );
}
